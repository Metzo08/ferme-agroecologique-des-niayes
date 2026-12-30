// =============================================================
// Serveur Express de la Ferme Agroécologique des Niayes
// - API REST sécurisée (catalogue, commandes, réservations…)
// - Logique métier côté serveur (totaux, stocks, places, dates)
// - Auth admin : bcrypt + JWT signé + rate limiting
// - Sert les fichiers statiques du site (dossier dist/)
// =============================================================
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from './db.js';
import { CREATE_TABLES, SOFT_MIGRATIONS, COLUMN_WHITELISTS, CONTENT_KEYS, ADMIN_ROLES } from './schema.js';
import { cleanText, cleanPhone, cleanMoney, todayStr, PAYMENT_STATUSES, DEVIS_STATUSES, isEmail } from './lib/validate.js';
import { notify, sendMail } from './lib/notify.js';
import { createPaymentRequest, gatewayEnabled, waveEnabled, paytechEnabled, verifyWebhookSignature, verifyWaveWebhookSignature, normalizeProvider } from './lib/payments.js';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false })); // CSP désactivée : styles inline massifs du front
app.use(cors({ origin: process.env.CORS_ORIGIN || true, credentials: false }));
app.use(express.json({ limit: '1mb' }));

// ── Authentification admin ───────────────────────────────────
// ADMIN_PASSWORD peut être en clair (rétrocompat) ou déjà hashé bcrypt.
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || '';
let ADMIN_PASSWORD_HASH = null;
if (process.env.ADMIN_PASSWORD_BCRYPT) {
  ADMIN_PASSWORD_HASH = process.env.ADMIN_PASSWORD_BCRYPT;
} else if (process.env.ADMIN_PASSWORD) {
  ADMIN_PASSWORD_HASH = bcrypt.hashSync(process.env.ADMIN_PASSWORD, 10);
}
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(48).toString('hex');
const TOKEN_TTL = '12h';

if (!JWT_SECRET_ENV_OK()) {
  console.warn('⚠️  JWT_SECRET absent : le secret est régénéré à chaque redémarrage (sessions admin invalidées).');
}
function JWT_SECRET_ENV_OK() {
  return Boolean(process.env.JWT_SECRET);
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de tentatives. Réessayez dans 15 minutes.' },
});

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de requêtes.' },
});
app.use('/api', apiLimiter);

app.post('/api/admin/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email et mot de passe requis.' });
  const cleanEmail = String(email).trim().toLowerCase();
  const FAKE_HASH = '$2a$10$C6UzMDM.H6dfI/f/IKcEeO7VTgxjrpU8k95Lxvtqk1PGCvXnLBDF6';

  try {
    // 1) Comptes en base (multi-admin, rôles)
    const { rows } = await pool.query(
      'SELECT "id", "email", "password_hash", "nom", "role" FROM "utilisateurs" WHERE "email" = $1 AND "actif" = true',
      [cleanEmail]
    );
    const user = rows[0];
    if (user) {
      const ok = await bcrypt.compare(String(password), user.password_hash || FAKE_HASH);
      if (!ok) return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
      const token = jwt.sign({ role: user.role || 'editeur', email: user.email, userId: user.id }, JWT_SECRET, { expiresIn: TOKEN_TTL });
      return res.json({ token, role: user.role || 'editeur', email: user.email, nom: user.nom });
    }

    // 2) Repli : administrateur défini par variables d'environnement
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD_HASH) {
      return res.status(500).json({ error: 'Admin non configuré sur le serveur (ADMIN_EMAIL / ADMIN_PASSWORD)' });
    }
    const emailOk = cleanEmail === ADMIN_EMAIL.toLowerCase();
    const hash = emailOk ? ADMIN_PASSWORD_HASH : FAKE_HASH;
    let passwordOk = false;
    try {
      passwordOk = emailOk && (await bcrypt.compare(String(password), hash));
    } catch {
      passwordOk = false;
    }
    if (!emailOk || !passwordOk) {
      return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    }
    // Auto-provisionnement du compte env comme super_admin (une seule fois)
    const envId = 'USR_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');
    await pool.query(
      `INSERT INTO "utilisateurs" ("id", "email", "password_hash", "nom", "role", "actif")
       VALUES ($1, $2, $3, 'Administrateur', 'super_admin', true)
       ON CONFLICT ("email") DO NOTHING`,
      [envId, cleanEmail, ADMIN_PASSWORD_HASH]
    );
    const token = jwt.sign({ role: 'super_admin', email: cleanEmail, userId: envId }, JWT_SECRET, { expiresIn: TOKEN_TTL });
    return res.json({ token, role: 'super_admin', email: cleanEmail, nom: 'Administrateur' });
  } catch (err) {
    console.error('POST /api/admin/login :', err.message);
    return res.status(500).json({ error: 'Erreur serveur lors de la connexion.' });
  }
});

const requireAuth = (req, res, next) => {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Non autorisé' });
  try {
    req.admin = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Session expirée. Veuillez vous reconnecter.' });
  }
};

// Autorisations par rôle :
//  - super_admin : tout
//  - editeur     : catalogue, contenus, commandes/réservations/devis (écriture)
//  - lecteur     : consultation seule
const ROLE_RIGHTS = {
  super_admin: ['catalogue', 'commandes', 'contenu', 'utilisateurs', 'statuts'],
  editeur: ['catalogue', 'commandes', 'contenu', 'statuts'],
  lecteur: [],
};

const can = (admin, right) => {
  const rights = ROLE_RIGHTS[admin?.role] || [];
  // Compatibilité : un jeton ancien sans rôle est considéré super_admin.
  if (!admin?.role) return true;
  return rights.includes(right);
};

const requireRight = (right) => (req, res, next) => {
  if (!can(req.admin, right)) {
    return res.status(403).json({ error: "Votre rôle n'autorise pas cette action." });
  }
  next();
};

app.get('/api/admin/check', requireAuth, (req, res) => {
  res.json({ ok: true, role: req.admin.role || 'super_admin', email: req.admin.email || '' });
});

// ── Santé du serveur ─────────────────────────────────────────
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected', time: new Date().toISOString() });
  } catch {
    res.status(500).json({ status: 'error', database: 'disconnected' });
  }
});

// ── Compteur de visiteurs réel (partagé côté serveur) ────────
app.post('/api/visits', async (req, res) => {
  try {
    const jour = new Date().toISOString().split('T')[0];
    const { rows } = await pool.query(
      `INSERT INTO "visites" ("jour", "total") VALUES ($1, 1)
       ON CONFLICT ("jour") DO UPDATE SET "total" = "visites"."total" + 1
       RETURNING "total"`
    );
    res.json({ jour, total: rows[0].total });
  } catch {
    res.json({ jour: null, total: null }); // non bloquant
  }
});

// ── Fabrique de routes CRUD protégées par whitelist ──────────
function sanitizeColumns(table, data) {
  const allowed = COLUMN_WHITELISTS[table] || [];
  const clean = {};
  for (const key of Object.keys(data || {})) {
    if (allowed.includes(key)) clean[key] = data[key];
  }
  return clean;
}

function createCrudRoutes(table, key, normalize = (x) => x) {
  const list = async (req, res) => {
    try {
      const { rows } = await pool.query(`SELECT * FROM "${table}" ORDER BY "created_at" ASC`);
      res.json(rows.map(normalize));
    } catch (err) {
      console.error(`GET /api/${key} :`, err.message);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  };

  const insert = async (req, res) => {
    try {
      const data = sanitizeColumns(table, req.body);
      if (Object.keys(data).length === 0) return res.status(400).json({ error: 'Données invalides' });
      const id = typeof data.name === 'string' || typeof data.title === 'string'
        ? `${table.slice(0, 1)}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`
        : `${table.slice(0, 1)}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
      const cols = Object.keys(data);
      const values = cols.map((c) => data[c]);
      const placeholders = cols.map((_, i) => `$${i + 2}`).join(', ');
      const setCols = cols.map((c) => `"${c}"`).join(', ');
      await pool.query(
        `INSERT INTO "${table}" ("id", ${setCols}) VALUES ($1, ${placeholders}) ON CONFLICT ("id") DO NOTHING`,
        [id, ...values]
      );
      res.status(201).json({ id, ...data });
    } catch (err) {
      console.error(`POST /api/${key} :`, err.message);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  };

  const update = async (req, res) => {
    try {
      const { id } = req.params;
      const data = sanitizeColumns(table, req.body);
      const cols = Object.keys(data);
      if (cols.length === 0) return res.json({ id });
      const setClause = cols.map((c, i) => `"${c}" = $${i + 1}`).join(', ');
      const values = cols.map((c) => data[c]);
      const { rowCount } = await pool.query(
        `UPDATE "${table}" SET ${setClause} WHERE "id" = $${cols.length + 1}`,
        [...values, id]
      );
      if (rowCount === 0) return res.status(404).json({ error: 'Introuvable' });
      res.json({ id, ...data });
    } catch (err) {
      console.error(`PUT /api/${key}/:id :`, err.message);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  };

  const remove = async (req, res) => {
    try {
      const { id } = req.params;
      await pool.query(`DELETE FROM "${table}" WHERE "id" = $1`, [id]);
      res.status(204).end();
    } catch (err) {
      console.error(`DELETE /api/${key}/:id :`, err.message);
      res.status(500).json({ error: 'Erreur serveur' });
    }
  };

  // Catalogue : lecture publique, écriture admin uniquement (droit catalogue).
  app.get(`/api/${key}`, list);
  app.post(`/api/${key}`, requireAuth, requireRight('catalogue'), insert);
  app.put(`/api/${key}/:id`, requireAuth, requireRight('catalogue'), update);
  app.delete(`/api/${key}/:id`, requireAuth, requireRight('catalogue'), remove);
}

const normalizeOrder = (o) => {
  let items = o.items;
  if (typeof items === 'string') {
    try { items = JSON.parse(items); } catch { items = []; }
  }
  return { ...o, items: items || [] };
};

createCrudRoutes('plantes', 'plantes');
createCrudRoutes('equipements', 'equipements');
createCrudRoutes('formations', 'formations');
createCrudRoutes('camping_spots', 'camping_spots');
createCrudRoutes('denrees', 'denrees');

// Données clients : lecture admin (pagination) — écriture via endpoints métier dédiés
app.get('/api/commandes', requireAuth, requireRight('commandes'), async (req, res) => {
  try {
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const offset = (page - 1) * limit;
    const { rows } = await pool.query(
      'SELECT * FROM "commandes" ORDER BY "created_at" DESC LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    const { rows: countRows } = await pool.query('SELECT count(*)::int AS total FROM "commandes"');
    res.json({ data: rows.map(normalizeOrder), total: countRows[0].total, page, limit });
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// Tableaux génériques paginés (réservations, inscriptions, devis, partenariat, notifications)
const PAGINATED_TABLES = ['reservations_camping', 'inscriptions_formations', 'demandes_devis', 'demandes_partenariat'];
PAGINATED_TABLES.forEach((t) => {
  app.get(`/api/${t}`, requireAuth, requireRight('commandes'), async (req, res) => {
    try {
      const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const { rows } = await pool.query(
        `SELECT * FROM "${t}" ORDER BY "created_at" DESC LIMIT $1 OFFSET $2`,
        [limit, (page - 1) * limit]
      );
      const { rows: countRows } = await pool.query(`SELECT count(*)::int AS total FROM "${t}"`);
      res.json({ data: rows, total: countRows[0].total, page, limit });
    } catch {
      res.status(500).json({ error: 'Erreur serveur' });
    }
  });

  // Suppression (nettoyage RGPD)
  app.delete(`/api/${t}/:id`, requireAuth, requireRight('commandes'), async (req, res) => {
    try {
      await pool.query(`DELETE FROM "${t}" WHERE "id" = $1`, [req.params.id]);
      res.status(204).end();
    } catch {
      res.status(500).json({ error: 'Erreur serveur' });
    }
  });
});

// ── Statuts de paiement / de traitement (modifiables par l'admin) ──
const STATUS_ROUTES = [
  { path: 'commandes', allowed: PAYMENT_STATUSES, column: 'statut_paiement' },
  { path: 'reservations_camping', allowed: PAYMENT_STATUSES, column: 'statut_paiement' },
  { path: 'inscriptions_formations', allowed: PAYMENT_STATUSES, column: 'statut_paiement' },
  { path: 'demandes_devis', allowed: DEVIS_STATUSES, column: 'statut' },
  { path: 'demandes_partenariat', allowed: DEVIS_STATUSES, column: 'statut' },
];

STATUS_ROUTES.forEach(({ path: table, allowed, column }) => {
  app.put(`/api/admin/${table}/:id/statut`, requireAuth, requireRight('statuts'), async (req, res) => {
    try {
      const statut = String(req.body?.statut || '').trim();
      if (!allowed.includes(statut)) {
        return res.status(400).json({ error: `Statut invalide. Valeurs possibles : ${allowed.join(', ')}` });
      }
      const { rowCount } = await pool.query(
        `UPDATE "${table}" SET "${column}" = $1 WHERE "id" = $2`,
        [statut, req.params.id]
      );
      if (rowCount === 0) return res.status(404).json({ error: 'Introuvable' });
      res.json({ id: req.params.id, statut });
    } catch (err) {
      console.error(`PUT /api/admin/${table}/:id/statut :`, err.message);
      res.status(500).json({ error: 'Erreur serveur.' });
    }
  });
});

// ── Endpoints métier publics (anonymes, validation + transactions) ──
// (cleanText, cleanPhone, cleanMoney, todayStr importés de ./lib/validate.js)

// Passer une commande boutique (calcule le total et décrémente les stocks en transaction)
app.post('/api/orders', async (req, res) => {
  const client = await pool.connect();
  try {
    const nom_client = cleanText(req.body?.nom_client, 120);
    const telephone = cleanPhone(req.body?.telephone);
    const delivery_mode = cleanText(req.body?.delivery_mode, 30);
    const delivery_slot = cleanText(req.body?.delivery_slot, 60);
    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 50) : [];
    if (!nom_client || !telephone || items.length === 0) {
      return res.status(400).json({ error: 'Nom, téléphone et au moins un article sont requis.' });
    }

    await client.query('BEGIN');
    const detailedItems = [];
    let total = 0;

    for (const raw of items) {
      // Types d'articles du panier : plantes (défaut), matériel boutique, denrées alimentaires
      const table = raw?.itemType === 'equipment' ? 'equipements'
        : raw?.itemType === 'denree' ? 'denrees'
        : 'plantes';
      const qty = Math.min(999, Math.max(1, parseInt(raw?.qty, 10) || 0));
      const { rows } = await client.query(
        `SELECT "id", "name", "price", "transportCost", "stock" FROM "${table}" WHERE "id" = $1 FOR UPDATE`,
        [String(raw?.id || '')]
      );
      const item = rows[0];
      if (!item) throw new BusinessError('Un article du panier n\'existe plus.');
      if (item.stock < qty) throw new BusinessError(`Stock insuffisant pour « ${item.name} » (${item.stock} restant(s)).`);

      await client.query(`UPDATE "${table}" SET "stock" = "stock" - $1 WHERE "id" = $2`, [qty, item.id]);
      const lineTotal = (cleanMoney(item.price) + cleanMoney(item.transportCost)) * qty;
      total += lineTotal;
      detailedItems.push({ id: item.id, name: item.name, price: cleanMoney(item.price), transportCost: cleanMoney(item.transportCost), qty, itemType: raw.itemType });
    }

    const id = 'ORD_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');
    let clientId = null;
    const rawClientToken = req.headers['x-client-token'] || (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (rawClientToken) {
      try {
        const decoded = jwt.verify(String(rawClientToken), JWT_SECRET);
        if (decoded && decoded.type === 'client' && decoded.id) clientId = decoded.id;
      } catch {
        clientId = null;
      }
    }
    await client.query(
      `INSERT INTO "commandes" ("id", "client_id", "nom_client", "telephone", "delivery_mode", "delivery_slot", "items", "total", "statut_paiement", "date")
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10)`,
      [id, clientId, nom_client, telephone, delivery_mode, delivery_slot, JSON.stringify(detailedItems), total, 'En attente', todayStr()]
    );
    await client.query('COMMIT');
    const payment = { id, total, statut_paiement: 'En attente' };
    // Notification admin + email optionnel (non bloquants)
    const msgOrd = `${nom_client} (${telephone}) — ${total.toLocaleString('fr-FR')} FCFA — ${detailedItems.length} article(s).`;
    notify({ type: 'commande', titre: 'Nouvelle commande boutique', message: msgOrd, refId: id });
    sendMail(`[FAEN] Nouvelle commande ${id}`, msgOrd).catch(() => {});
    res.status(201).json(payment);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    if (err instanceof BusinessError) return res.status(409).json({ error: err.message });
    console.error('POST /api/orders :', err.message);
    res.status(500).json({ error: 'Erreur serveur lors de la commande.' });
  } finally {
    client.release();
  }
});

// Réserver un emplacement de camping (anti double-réservation par chevauchement de dates)
app.post('/api/reservations', async (req, res) => {
  const client = await pool.connect();
  try {
    const spotId = String(req.body?.spotId || '');
    const dateDebut = String(req.body?.dateDebut || '');
    const dateFin = String(req.body?.dateFin || '');
    const nom_client = cleanText(req.body?.nom_client, 120);
    const telephone = cleanPhone(req.body?.telephone);
    const email = cleanText(req.body?.email, 160);

    if (!nom_client || !telephone || !/^\d{4}-\d{2}-\d{2}$/.test(dateDebut) || !/^\d{4}-\d{2}-\d{2}$/.test(dateFin)) {
      return res.status(400).json({ error: 'Coordonnées et dates valides requises.' });
    }
    if (dateFin <= dateDebut) {
      return res.status(400).json({ error: 'La date de fin doit être après la date de début.' });
    }

    await client.query('BEGIN');
    const { rows: spots } = await client.query(`SELECT * FROM "camping_spots" WHERE "id" = $1 FOR UPDATE`, [spotId]);
    const spot = spots[0];
    if (!spot) throw new BusinessError('Emplacement introuvable.');

    const { rows: overlaps } = await client.query(
      `SELECT 1 FROM "reservations_camping"
       WHERE "emplacement_nom" = $1 AND "ferme" = $2 AND "date_fin" > $3::date AND "date_debut" < $4::date
       LIMIT 1`,
      [spot.name, spot.location, dateDebut, dateFin]
    );
    if (overlaps.length > 0) throw new BusinessError('Ces dates sont déjà réservées pour cet emplacement.');

    const nights = Math.ceil((new Date(dateFin) - new Date(dateDebut)) / 86400000);
    const montantTotal = nights * cleanMoney(spot.price);
    const id = 'RES_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');
    await client.query(
      `INSERT INTO "reservations_camping"
        ("id", "nom_client", "telephone_client", "email_client", "date_debut", "date_fin", "statut_paiement", "montant_total", "emplacement_nom", "ferme")
       VALUES ($1, $2, $3, $4, $5::date, $6::date, $7, $8, $9, $10)`,
      [id, nom_client, telephone, email, dateDebut, dateFin, 'En attente', montantTotal, spot.name, spot.location]
    );
    await client.query('COMMIT');
    const msgRes = `${nom_client} (${telephone}) — ${spot.name} à ${spot.location} — ${nights} nuit(s) — ${montantTotal.toLocaleString('fr-FR')} FCFA.`;
    notify({ type: 'reservation', titre: 'Nouvelle réservation camping', message: msgRes, refId: id });
    sendMail(`[FAEN] Nouvelle réservation camping ${id}`, msgRes).catch(() => {});
    res.status(201).json({ id, montant_total: montantTotal, nuits: nights, statut_paiement: 'En attente' });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    if (err instanceof BusinessError) return res.status(409).json({ error: err.message });
    console.error('POST /api/reservations :', err.message);
    res.status(500).json({ error: 'Erreur serveur lors de la réservation.' });
  } finally {
    client.release();
  }
});

// S'inscrire à une formation (décrémente les places restantes en transaction)
app.post('/api/inscriptions', async (req, res) => {
  const client = await pool.connect();
  try {
    const trainingId = String(req.body?.trainingId || '');
    const option = req.body?.option === 'deposit' ? 'deposit' : 'full';
    const nom_apprenant = cleanText(req.body?.nom_apprenant, 120);
    const telephone = cleanPhone(req.body?.telephone);
    const email = cleanText(req.body?.email, 160);

    if (!nom_apprenant || !telephone || !email.includes('@')) {
      return res.status(400).json({ error: 'Coordonnées valides requises.' });
    }

    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE "formations"
       SET "availablePlaces" = "availablePlaces" - 1
       WHERE "id" = $1 AND "availablePlaces" > 0
       RETURNING "title", "price", "availablePlaces"`,
      [trainingId]
    );
    const training = rows[0];
    if (!training) throw new BusinessError('Cette formation est complète ou introuvable.');

    const toPay = option === 'deposit' ? Math.round(cleanMoney(training.price) * 0.3) : cleanMoney(training.price);
    const id = 'INS_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');
    await client.query(
      `INSERT INTO "inscriptions_formations"
        ("id", "nom_apprenant", "telephone", "email", "formation_titre", "statut_paiement", "montant_paye")
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, nom_apprenant, telephone, email, training.title, option === 'deposit' ? 'Acompte' : 'En attente', toPay]
    );
    await client.query('COMMIT');
    const msgIns = `${nom_apprenant} (${telephone}) — ${training.title} — ${toPay.toLocaleString('fr-FR')} FCFA.`;
    notify({ type: 'inscription', titre: 'Nouvelle inscription formation', message: msgIns, refId: id });
    sendMail(`[FAEN] Nouvelle inscription formation ${id}`, msgIns).catch(() => {});
    res.status(201).json({ id, montant_paye: toPay, statut_paiement: option === 'deposit' ? 'Acompte' : 'En attente' });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    if (err instanceof BusinessError) return res.status(409).json({ error: err.message });
    console.error('POST /api/inscriptions :', err.message);
    res.status(500).json({ error: 'Erreur serveur lors de l\'inscription.' });
  } finally {
    client.release();
  }
});

// Demande de devis (publique, sans données sensibles en retour)
app.post('/api/devis', async (req, res) => {
  try {
    const nom_demandeur = cleanText(req.body?.nom_demandeur, 120);
    const email = cleanText(req.body?.email, 160);
    const telephone = cleanPhone(req.body?.telephone);
    if (!nom_demandeur || (!email.includes('@') && !telephone)) {
      return res.status(400).json({ error: 'Nom et un moyen de contact sont requis.' });
    }
    const id = 'DEV_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');
    await pool.query(
      `INSERT INTO "demandes_devis"
        ("id", "nom_demandeur", "entreprise_collectivite", "email", "telephone", "type_service", "details_projet", "statut", "date")
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'Nouveau', $8)`,
      [
        id,
        nom_demandeur,
        cleanText(req.body?.entreprise_collectivite, 160) || 'Particulier',
        email,
        telephone,
        cleanText(req.body?.type_service, 120),
        cleanText(req.body?.details_projet, 4000),
        todayStr(),
      ]
    );
    res.status(201).json({ id });
    const msgDev = `${nom_demandeur} (${telephone || email}) — ${cleanText(req.body?.type_service, 60) || 'service non précisé'}.`;
    notify({ type: 'devis', titre: 'Nouvelle demande de devis', message: msgDev, refId: id });
    sendMail(`[FAEN] Nouvelle demande de devis ${id}`, msgDev).catch(() => {});
  } catch (err) {
    console.error('POST /api/devis :', err.message);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// Demande de partenariat (publique, persistée en base pour l'espace admin)
app.post('/api/partenariat', async (req, res) => {
  try {
    const nom_demandeur = cleanText(req.body?.nom_demandeur, 120);
    const email = cleanText(req.body?.email, 160);
    const telephone = cleanPhone(req.body?.telephone);
    if (!nom_demandeur || (!email.includes('@') && !telephone)) {
      return res.status(400).json({ error: 'Nom et un moyen de contact sont requis.' });
    }
    const id = 'PART_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');
    await pool.query(
      `INSERT INTO "demandes_partenariat"
        ("id", "nom_demandeur", "email", "telephone", "type_partenariat", "message", "statut", "date")
       VALUES ($1, $2, $3, $4, $5, $6, 'Nouveau', $7)`,
      [
        id,
        nom_demandeur,
        email,
        telephone,
        cleanText(req.body?.type_partenariat, 60) || 'collaborateur',
        cleanText(req.body?.message, 4000),
        todayStr(),
      ]
    );
    res.status(201).json({ id });
    const msgPart = `${nom_demandeur} (${telephone || email}) — ${cleanText(req.body?.type_partenariat, 40) || 'type non précisé'}.`;
    notify({ type: 'partenariat', titre: 'Nouvelle demande de partenariat', message: msgPart, refId: id });
    sendMail(`[FAEN] Nouvelle demande de partenariat ${id}`, msgPart).catch(() => {});
  } catch (err) {
    console.error('POST /api/partenariat :', err.message);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

class BusinessError extends Error {}

// ── Notifications admin ──────────────────────────────────────
app.get('/api/admin/notifications', requireAuth, async (req, res) => {
  try {
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 30));
    const { rows } = await pool.query(
      'SELECT * FROM "notifications" ORDER BY "created_at" DESC LIMIT $1',
      [limit]
    );
    const { rows: c } = await pool.query('SELECT count(*)::int AS total FROM "notifications" WHERE "lu" = false');
    res.json({ data: rows, nonLues: c[0].total });
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.put('/api/admin/notifications/:id/lu', requireAuth, async (req, res) => {
  try {
    await pool.query('UPDATE "notifications" SET "lu" = true WHERE "id" = $1', [req.params.id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.put('/api/admin/notifications/marquer-tout-lu', requireAuth, async (_req, res) => {
  try {
    await pool.query('UPDATE "notifications" SET "lu" = true');
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ── CMS éditorial (contenus modifiables de toute la plateforme) ──
app.get('/api/content', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT "cle", "valeur" FROM "site_content"');
    const content = {};
    rows.forEach((r) => { content[r.cle] = r.valeur; });
    res.json(content);
  } catch {
    res.json({});
  }
});

app.put('/api/admin/content/:cle', express.json({ limit: '16mb' }), requireAuth, requireRight('contenu'), async (req, res) => {
  try {
    const cle = String(req.params.cle || '');
    if (!CONTENT_KEYS.includes(cle)) {
      return res.status(400).json({ error: 'Clé de contenu inconnue.' });
    }
    const valeur = req.body?.valeur;
    if (typeof valeur !== 'object' || valeur === null) {
      return res.status(400).json({ error: 'Contenu invalide.' });
    }
    await pool.query(
      `INSERT INTO "site_content" ("cle", "valeur") VALUES ($1, $2::jsonb)
       ON CONFLICT ("cle") DO UPDATE SET "valeur" = $2::jsonb, "updated_at" = NOW()`,
      [cle, JSON.stringify(valeur)]
    );
    res.json({ cle, valeur });
  } catch (err) {
    console.error('PUT /api/admin/content/:cle :', err.message);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// ── Comptes clients (suivi de leurs commandes) ──
const clientAuth = (req, res, next) => {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Non connecté' });
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.type !== 'client') return res.status(401).json({ error: 'Session client invalide' });
    req.client = payload;
    next();
  } catch {
    return res.status(401).json({ error: 'Session expirée. Reconnectez-vous.' });
  }
};

app.post('/api/clients/register', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const nom = cleanText(req.body?.nom, 120);
    const telephone = cleanPhone(req.body?.telephone);
    const password = String(req.body?.password || '');
    if (!isEmail(email) || password.length < 8) {
      return res.status(400).json({ error: 'Email valide et mot de passe de 8 caractères minimum requis.' });
    }
    const id = 'CLI_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');
    await pool.query(
      `INSERT INTO "clients" ("id", "email", "password_hash", "nom", "telephone")
       VALUES ($1, $2, $3, $4, $5)`,
      [id, email, bcrypt.hashSync(password, 10), nom, telephone]
    );
    const token = jwt.sign({ type: 'client', id, email }, JWT_SECRET, { expiresIn: '30d' });
    res.status(201).json({ token, client: { id, email, nom, telephone } });
  } catch (err) {
    if (String(err.message).includes('duplicate key')) {
      return res.status(409).json({ error: 'Un compte existe déjà avec cet email.' });
    }
    console.error('POST /api/clients/register :', err.message);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

app.post('/api/clients/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const { rows } = await pool.query(
      'SELECT "id", "email", "password_hash", "nom", "telephone" FROM "clients" WHERE "email" = $1',
      [email]
    );
    const client = rows[0];
    if (!client || !(await bcrypt.compare(password, client.password_hash))) {
      return res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
    }
    const token = jwt.sign({ type: 'client', id: client.id, email: client.email }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, client: { id: client.id, email: client.email, nom: client.nom, telephone: client.telephone } });
  } catch (err) {
    console.error('POST /api/clients/login :', err.message);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

app.get('/api/clients/me', clientAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT "id", "email", "nom", "telephone" FROM "clients" WHERE "id" = $1',
      [req.client.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Compte introuvable.' });
    res.json(rows[0]);
  } catch {
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

app.get('/api/clients/me/orders', clientAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM "commandes" WHERE "client_id" = $1 ORDER BY "created_at" DESC LIMIT 50',
      [req.client.id]
    );
    res.json(rows.map(normalizeOrder));
  } catch {
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// ── Gestion des administrateurs (super_admin uniquement) ──
app.get('/api/admin/utilisateurs', requireAuth, requireRight('utilisateurs'), async (_req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT "id", "email", "nom", "role", "actif", "created_at" FROM "utilisateurs" ORDER BY "created_at" ASC'
    );
    res.json(rows);
  } catch {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

app.post('/api/admin/utilisateurs', requireAuth, requireRight('utilisateurs'), async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const nom = cleanText(req.body?.nom, 120);
    const role = ADMIN_ROLES.includes(req.body?.role) ? req.body.role : 'editeur';
    const password = String(req.body?.password || '');
    if (!isEmail(email) || password.length < 8) {
      return res.status(400).json({ error: 'Email valide et mot de passe de 8 caractères minimum requis.' });
    }
    const id = 'USR_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');
    await pool.query(
      `INSERT INTO "utilisateurs" ("id", "email", "password_hash", "nom", "role") VALUES ($1, $2, $3, $4, $5)`,
      [id, email, bcrypt.hashSync(password, 10), nom, role]
    );
    res.status(201).json({ id, email, nom, role });
  } catch (err) {
    if (String(err.message).includes('duplicate key')) {
      return res.status(409).json({ error: 'Cet email existe déjà.' });
    }
    console.error('POST /api/admin/utilisateurs :', err.message);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

app.put('/api/admin/utilisateurs/:id', requireAuth, requireRight('utilisateurs'), async (req, res) => {
  try {
    const { id } = req.params;
    const nom = cleanText(req.body?.nom, 120);
    const role = ADMIN_ROLES.includes(req.body?.role) ? req.body.role : 'editeur';
    const actif = req.body?.actif !== false;
    const password = String(req.body?.password || '');
    if (id === req.admin.userId && (!actif || role !== 'super_admin')) {
      return res.status(400).json({ error: 'Impossible de retirer vos propres droits super admin.' });
    }
    if (password && password.length < 8) {
      return res.status(400).json({ error: 'Mot de passe de 8 caractères minimum requis.' });
    }
    if (password) {
      await pool.query(
        'UPDATE "utilisateurs" SET "nom" = $1, "role" = $2, "actif" = $3, "password_hash" = $4 WHERE "id" = $5',
        [nom, role, actif, bcrypt.hashSync(password, 10), id]
      );
    } else {
      await pool.query(
        'UPDATE "utilisateurs" SET "nom" = $1, "role" = $2, "actif" = $3 WHERE "id" = $4',
        [nom, role, actif, id]
      );
    }
    res.json({ id, nom, role, actif });
  } catch (err) {
    console.error('PUT /api/admin/utilisateurs/:id :', err.message);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

app.delete('/api/admin/utilisateurs/:id', requireAuth, requireRight('utilisateurs'), async (req, res) => {
  try {
    if (req.params.id === req.admin.userId) {
      return res.status(400).json({ error: 'Impossible de supprimer votre propre compte.' });
    }
    await pool.query('DELETE FROM "utilisateurs" WHERE "id" = $1', [req.params.id]);
    res.status(204).end();
  } catch {
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// ── Paiements : initier (Wave Business, PayTech ou Mobile Money manuel) ──
app.get('/api/payments/config', (_req, res) => {
  res.json({
    gatewayEnabled: gatewayEnabled(),
    waveEnabled: waveEnabled(),
    paytechEnabled: paytechEnabled(),
  });
});

app.post('/api/payments/init', async (req, res) => {
  const client = await pool.connect();
  try {
    const reference = cleanText(req.body?.reference, 60);
    const typeDocument = ['commande', 'reservation', 'inscription'].includes(req.body?.typeDocument)
      ? req.body.typeDocument : 'commande';
    const provider = normalizeProvider(req.body?.provider);
    const montant = cleanMoney(req.body?.montant);
    if (!reference || montant <= 0) {
      return res.status(400).json({ error: 'Référence et montant valides requis.' });
    }

    let payment = { mode: 'manuel', provider };
    try {
      payment = await createPaymentRequest({
        amount: montant,
        reference,
        provider,
        description: req.body?.description,
        customerPhone: req.body?.telephone,
      });
    } catch (err) {
      console.error('createPaymentRequest :', err.message);
    }

    const id = 'PAY_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');
    await client.query(
      `INSERT INTO "paiements" ("id", "reference", "type_document", "document_id", "fournisseur", "mode", "montant", "statut", "payload")
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'En attente', $8::jsonb)
       ON CONFLICT ("reference") DO NOTHING`,
      [id, reference, typeDocument, cleanText(req.body?.documentId, 60), provider, payment.mode, montant, JSON.stringify(payment)]
    );

    res.status(201).json({ id, reference, mode: payment.mode, paymentUrl: payment.paymentUrl || null, provider });
  } catch (err) {
    console.error('POST /api/payments/init :', err.message);
    res.status(500).json({ error: 'Erreur serveur lors de la création du paiement.' });
  } finally {
    client.release();
  }
});

// Webhook passerelle (confirmation automatique du paiement)
app.post('/api/payments/webhook', async (req, res) => {
  try {
    const payload = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const hmac = req.headers['x-paytech-hmac'] || payload?.hmac || '';
    if (!verifyWebhookSignature(payload, hmac)) {
      return res.status(403).json({ error: 'Signature invalide.' });
    }
    const reference = cleanText(payload?.ref_command, 60);
    if (!reference) return res.status(400).json({ error: 'Référence manquante.' });
    const statut = String(payload?.event_type || payload?.type || '') === 'sale_complete' ? 'Payé' : 'En attente';

    await pool.query('UPDATE "paiements" SET "statut" = $1 WHERE "reference" = $2', [statut, reference]);

    if (statut === 'Payé') {
      const { rows } = await pool.query(
        'SELECT "type_document", "document_id" FROM "paiements" WHERE "reference" = $1',
        [reference]
      );
      const p = rows[0];
      const tableMap = { commande: 'commandes', reservation: 'reservations_camping', inscription: 'inscriptions_formations' };
      if (p && tableMap[p.type_document] && p.document_id) {
        await pool.query(
          `UPDATE "${tableMap[p.type_document]}" SET "statut_paiement" = 'Payé' WHERE "id" = $1`,
          [p.document_id]
        );
      }
      await notify({ type: 'paiement', titre: 'Paiement confirmé', message: `Paiement ${reference} confirmé automatiquement.`, refId: reference });
      sendMail(`[FAEN] Paiement confirmé ${reference}`, `Le paiement ${reference} a été confirmé automatiquement par la passerelle.`).catch(() => {});
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('POST /api/payments/webhook :', err.message);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});



// Webhook Wave Business direct (confirmation automatique du paiement)
app.post('/api/payments/wave-webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body || {});
    const sig = req.headers['wave-signature'] || '';
    if (!verifyWaveWebhookSignature(rawBody, sig)) {
      return res.status(403).json({ error: 'Signature Wave invalide.' });
    }
    const payload = typeof req.body === 'string' ? JSON.parse(req.body) : (Buffer.isBuffer(req.body) ? JSON.parse(rawBody) : req.body);
    const reference = cleanText(payload?.data?.client_reference || payload?.client_reference, 60);
    const status = String(payload?.data?.payment_status || payload?.type || '');
    if (!reference) return res.status(400).json({ error: 'Référence manquante.' });
    if (status === 'succeeded' || status === 'checkout.session.completed') {
      await pool.query('UPDATE "paiements" SET "statut" = $1 WHERE "reference" = $2', ['Payé', reference]);
      const { rows } = await pool.query('SELECT "type_document", "document_id" FROM "paiements" WHERE "reference" = $1', [reference]);
      const p = rows[0];
      const tableMap = { commande: 'commandes', reservation: 'reservations_camping', inscription: 'inscriptions_formations' };
      if (p && tableMap[p.type_document] && p.document_id) {
        await pool.query(`UPDATE "${tableMap[p.type_document]}" SET "statut_paiement" = 'Payé' WHERE "id" = $1`, [p.document_id]);
      }
      await notify({ type: 'paiement', titre: 'Paiement Wave confirmé', message: `Paiement Wave ${reference} confirmé automatiquement.`, refId: reference });
      sendMail(`[FAEN] Paiement Wave confirmé ${reference}`, `Le paiement Wave ${reference} a été confirmé automatiquement.`).catch(() => {});
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('POST /api/payments/wave-webhook :', err.message);
    res.status(500).json({ error: 'Erreur serveur.' });
  }
});

// ── Sitemap SEO dynamique (inclut produits, denrées & formations en base) ──
app.get('/sitemap.xml', async (_req, res) => {
  const base = (process.env.PUBLIC_BASE_URL || 'https://fermesdesniayes.com').replace(/\/+$/, '');
  const staticPaths = ['', '/farms', '/nursery', '/shop', '/marche', '/camping', '/trainings', '/services', '/pisciculture', '/apiculture', '/transformation', '/partenariat', '/mentions-legales', '/cgv'];
  const urls = staticPaths.map((p) => `<url><loc>${base}${p || '/'}</loc><changefreq>weekly</changefreq></url>`);
  try {
    const queries = [
      ['plant', 'plantes'],
      ['equipment', 'equipements'],
      ['denree', 'denrees'],
      ['training', 'formations'],
    ];
    for (const [type, table] of queries) {
      const { rows } = await pool.query(`SELECT "id" FROM "${table}" LIMIT 500`);
      for (const r of rows) {
        urls.push(`<url><loc>${base}/produit/${type}/${encodeURIComponent(r.id)}</loc><changefreq>weekly</changefreq></url>`);
      }
    }
  } catch {
    // Fallback statique si la base est momentanément indisponible
  }
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  ${urls.join('\n  ')}\n</urlset>`);
});

// ── Fichiers statiques du site (build) ───────────────────────
const distPath = path.join(__dirname, '..', 'dist');
// Compatibilité descendante : anciens chemins /images/*.jpg|jpeg|png → .webp
app.use('/images', (req, _res, next) => {
  if (/\.(jpe?g|png)$/i.test(req.path) && !req.path.endsWith('logo_faen.jpeg')) {
    const webpRel = req.path.replace(/\.(jpe?g|png)$/i, '.webp');
    if (fs.existsSync(path.join(distPath, 'images', webpRel))) {
      req.url = webpRel;
    }
  }
  next();
});
app.use(express.static(distPath, { maxAge: isProd ? '7d' : 0, setHeaders: (res, p) => {
  if (p.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
} }));

// Fallback SPA : toutes les routes non-API renvoient index.html
app.get(/^\/(?!api).*/, (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// ── Démarrage ────────────────────────────────────────────────
app.listen(PORT, async () => {
  console.log(`✅ Serveur démarré sur le port ${PORT}`);
  try {
    for (const sql of CREATE_TABLES) {
      await pool.query(sql);
    }
    // Migrations douces (nouvelles colonnes sans casser l'existant)
    for (const sql of SOFT_MIGRATIONS) {
      await pool.query(sql);
    }
    // Migration douce : anciens statuts 'Payé' par défaut → on ne touche qu'aux nouvelles lignes.
    console.log('✅ Tables PostgreSQL vérifiées / créées.');
  } catch (err) {
    console.error('⚠️  Impossible de vérifier les tables :', err.message);
  }
});
