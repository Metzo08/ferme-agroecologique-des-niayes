// Définitions SQL des tables (source de vérité unique — ancien doublon database/ supprimé)

export const CREATE_TABLES = [
  `CREATE TABLE IF NOT EXISTS "plantes" (
    "id"             TEXT PRIMARY KEY,
    "name"           TEXT NOT NULL,
    "category"       TEXT DEFAULT '',
    "price"          DOUBLE PRECISION DEFAULT 0,
    "stock"          INTEGER DEFAULT 0,
    "transportCost"  DOUBLE PRECISION DEFAULT 0,
    "location"       TEXT DEFAULT 'both',
    "soil"           TEXT DEFAULT '',
    "water"          TEXT DEFAULT 'moyen',
    "sun"            TEXT DEFAULT 'plein-soleil',
    "image"          TEXT DEFAULT '',
    "description"    TEXT DEFAULT '',
    "tips"           TEXT DEFAULT '',
    "created_at"     TIMESTAMPTZ DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS "equipements" (
    "id"             TEXT PRIMARY KEY,
    "name"           TEXT NOT NULL,
    "category"       TEXT DEFAULT '',
    "price"          DOUBLE PRECISION DEFAULT 0,
    "stock"          INTEGER DEFAULT 0,
    "transportCost"  DOUBLE PRECISION DEFAULT 0,
    "location"       TEXT DEFAULT 'both',
    "image"          TEXT DEFAULT '',
    "description"    TEXT DEFAULT '',
    "specs"          TEXT DEFAULT '',
    "created_at"     TIMESTAMPTZ DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS "formations" (
    "id"               TEXT PRIMARY KEY,
    "title"            TEXT NOT NULL,
    "location"         TEXT DEFAULT '',
    "duration"         TEXT DEFAULT '',
    "date"             TEXT DEFAULT '',
    "price"            DOUBLE PRECISION DEFAULT 0,
    "availablePlaces"  INTEGER DEFAULT 0,
    "image"            TEXT DEFAULT '',
    "description"      TEXT DEFAULT '',
    "created_at"       TIMESTAMPTZ DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS "camping_spots" (
    "id"           TEXT PRIMARY KEY,
    "name"         TEXT NOT NULL,
    "type"         TEXT DEFAULT 'Nu',
    "price"        DOUBLE PRECISION DEFAULT 0,
    "capacity"     INTEGER DEFAULT 1,
    "location"     TEXT DEFAULT 'Mboro',
    "image"        TEXT DEFAULT '',
    "description"  TEXT DEFAULT '',
    "created_at"   TIMESTAMPTZ DEFAULT NOW()
  )`,

  // Denrées alimentaires du Marché des Niayes (légumes, viandes, poissons, fruits…)
  `CREATE TABLE IF NOT EXISTS "denrees" (
    "id"             TEXT PRIMARY KEY,
    "name"           TEXT NOT NULL,
    "category"       TEXT DEFAULT 'Légumes',
    "unite"          TEXT DEFAULT 'kg',
    "price"          DOUBLE PRECISION DEFAULT 0,
    "stock"          DOUBLE PRECISION DEFAULT 0,
    "transportCost"  DOUBLE PRECISION DEFAULT 0,
    "location"       TEXT DEFAULT 'both',
    "image"          TEXT DEFAULT '',
    "description"    TEXT DEFAULT '',
    "created_at"     TIMESTAMPTZ DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS "commandes" (
    "id"               TEXT PRIMARY KEY,
    "nom_client"       TEXT DEFAULT '',
    "telephone"        TEXT DEFAULT '',
    "items"            JSONB DEFAULT '[]',
    "total"            DOUBLE PRECISION DEFAULT 0,
    "statut_paiement"  TEXT DEFAULT 'En attente',
    "date"             TEXT DEFAULT '',
    "created_at"       TIMESTAMPTZ DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS "reservations_camping" (
    "id"               TEXT PRIMARY KEY,
    "nom_client"       TEXT DEFAULT '',
    "telephone_client" TEXT DEFAULT '',
    "email_client"     TEXT DEFAULT '',
    "date_debut"       DATE,
    "date_fin"         DATE,
    "statut_paiement"  TEXT DEFAULT 'En attente',
    "montant_total"    DOUBLE PRECISION DEFAULT 0,
    "emplacement_nom"  TEXT DEFAULT '',
    "ferme"            TEXT DEFAULT '',
    "created_at"       TIMESTAMPTZ DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS "inscriptions_formations" (
    "id"               TEXT PRIMARY KEY,
    "nom_apprenant"    TEXT DEFAULT '',
    "telephone"        TEXT DEFAULT '',
    "email"            TEXT DEFAULT '',
    "formation_titre"  TEXT DEFAULT '',
    "statut_paiement"  TEXT DEFAULT 'En attente',
    "montant_paye"     DOUBLE PRECISION DEFAULT 0,
    "created_at"       TIMESTAMPTZ DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS "demandes_devis" (
    "id"                     TEXT PRIMARY KEY,
    "nom_demandeur"          TEXT DEFAULT '',
    "entreprise_collectivite" TEXT DEFAULT 'Particulier',
    "email"                  TEXT DEFAULT '',
    "telephone"              TEXT DEFAULT '',
    "type_service"           TEXT DEFAULT '',
    "details_projet"         TEXT DEFAULT '',
    "statut"                 TEXT DEFAULT 'Nouveau',
    "date"                   TEXT DEFAULT '',
    "created_at"             TIMESTAMPTZ DEFAULT NOW()
  )`,

  `CREATE TABLE IF NOT EXISTS "demandes_partenariat" (
    "id"                TEXT PRIMARY KEY,
    "nom_demandeur"     TEXT DEFAULT '',
    "email"             TEXT DEFAULT '',
    "telephone"         TEXT DEFAULT '',
    "type_partenariat"  TEXT DEFAULT 'collaborateur',
    "message"           TEXT DEFAULT '',
    "statut"            TEXT DEFAULT 'Nouveau',
    "date"              TEXT DEFAULT '',
    "created_at"        TIMESTAMPTZ DEFAULT NOW()
  )`,

  // Compteur de visiteurs réels (côté serveur, partagé entre tous les navigateurs)
  `CREATE TABLE IF NOT EXISTS "visites" (
    "jour"   TEXT PRIMARY KEY,
    "total"  INTEGER DEFAULT 0
  )`,

  // Comptes administrateurs (multi-admin avec rôles)
  `CREATE TABLE IF NOT EXISTS "utilisateurs" (
    "id"            TEXT PRIMARY KEY,
    "email"         TEXT UNIQUE NOT NULL,
    "password_hash" TEXT NOT NULL,
    "nom"           TEXT DEFAULT '',
    "role"          TEXT DEFAULT 'editeur',
    "actif"         BOOLEAN DEFAULT true,
    "created_at"    TIMESTAMPTZ DEFAULT NOW()
  )`,

  // Comptes clients (suivi des commandes)
  `CREATE TABLE IF NOT EXISTS "clients" (
    "id"            TEXT PRIMARY KEY,
    "email"         TEXT UNIQUE NOT NULL,
    "password_hash" TEXT NOT NULL,
    "nom"           TEXT DEFAULT '',
    "telephone"     TEXT DEFAULT '',
    "created_at"    TIMESTAMPTZ DEFAULT NOW()
  )`,

  // Notifications internes pour l'espace admin
  `CREATE TABLE IF NOT EXISTS "notifications" (
    "id"         TEXT PRIMARY KEY,
    "type"       TEXT DEFAULT 'info',
    "titre"      TEXT DEFAULT '',
    "message"    TEXT DEFAULT '',
    "ref_id"     TEXT,
    "lu"         BOOLEAN DEFAULT false,
    "created_at" TIMESTAMPTZ DEFAULT NOW()
  )`,

  // Contenu éditorial modifiable (CMS) : clé → JSON
  `CREATE TABLE IF NOT EXISTS "site_content" (
    "cle"        TEXT PRIMARY KEY,
    "valeur"     JSONB DEFAULT '{}'::jsonb,
    "updated_at" TIMESTAMPTZ DEFAULT NOW()
  )`,

  // Transactions de paiement (passerelle en ligne ou Mobile Money manuel)
  `CREATE TABLE IF NOT EXISTS "paiements" (
    "id"            TEXT PRIMARY KEY,
    "reference"     TEXT UNIQUE NOT NULL,
    "type_document" TEXT DEFAULT 'commande',
    "document_id"   TEXT DEFAULT '',
    "fournisseur"   TEXT DEFAULT '',
    "mode"          TEXT DEFAULT 'manuel',
    "montant"       DOUBLE PRECISION DEFAULT 0,
    "statut"        TEXT DEFAULT 'En attente',
    "payload"       JSONB DEFAULT '{}'::jsonb,
    "created_at"    TIMESTAMPTZ DEFAULT NOW()
  )`,
];

// Migrations douces : colonnes ajoutées sans casser une base existante.
export const SOFT_MIGRATIONS = [
  `ALTER TABLE "commandes" ADD COLUMN IF NOT EXISTS "client_id" TEXT`,
  `ALTER TABLE "commandes" ADD COLUMN IF NOT EXISTS "email_client" TEXT DEFAULT ''`,
  `ALTER TABLE "commandes" ADD COLUMN IF NOT EXISTS "reference_paiement" TEXT DEFAULT ''`,
  `ALTER TABLE "commandes" ADD COLUMN IF NOT EXISTS "delivery_mode" TEXT DEFAULT ''`,
  `ALTER TABLE "commandes" ADD COLUMN IF NOT EXISTS "delivery_slot" TEXT DEFAULT ''`,
  `ALTER TABLE "denrees" ADD COLUMN IF NOT EXISTS "date_recolte" TEXT DEFAULT ''`,
  `ALTER TABLE "denrees" ADD COLUMN IF NOT EXISTS "dlc" TEXT DEFAULT ''`,
  `ALTER TABLE "denrees" ADD COLUMN IF NOT EXISTS "featured" BOOLEAN DEFAULT false`,
  `ALTER TABLE "denrees" ADD COLUMN IF NOT EXISTS "gallery" JSONB DEFAULT '[]'::jsonb`,
];

// Rattachement d'un administrateur aux tables éditables (droits par rôle)
export const ADMIN_ROLES = ['super_admin', 'editeur', 'lecteur'];

// Colonnes modifiables par table (protection contre l'injection via les clés JSON)
export const COLUMN_WHITELISTS = {
  plantes: ['name', 'category', 'price', 'stock', 'transportCost', 'location', 'soil', 'water', 'sun', 'image', 'description', 'tips'],
  equipements: ['name', 'category', 'price', 'stock', 'transportCost', 'location', 'image', 'description', 'specs'],
  formations: ['title', 'location', 'duration', 'date', 'price', 'availablePlaces', 'image', 'description'],
  camping_spots: ['name', 'type', 'price', 'capacity', 'location', 'image', 'description'],
  denrees: ['name', 'category', 'unite', 'price', 'stock', 'transportCost', 'location', 'image', 'description', 'date_recolte', 'dlc', 'featured', 'gallery'],
  commandes: ['nom_client', 'telephone', 'items', 'total', 'statut_paiement', 'date'],
  reservations_camping: ['nom_client', 'telephone_client', 'email_client', 'date_debut', 'date_fin', 'statut_paiement', 'montant_total', 'emplacement_nom', 'ferme'],
  inscriptions_formations: ['nom_apprenant', 'telephone', 'email', 'formation_titre', 'statut_paiement', 'montant_paye'],
  demandes_devis: ['nom_demandeur', 'entreprise_collectivite', 'email', 'telephone', 'type_service', 'details_projet', 'statut', 'date'],
  demandes_partenariat: ['nom_demandeur', 'email', 'telephone', 'type_partenariat', 'message', 'statut', 'date'],
  utilisateurs: ['nom', 'role', 'actif'],
  site_content: ['valeur'],
};

// Clés de contenu éditorial gérées par le CMS (modifiables dans l'admin).
export const CONTENT_KEYS = [
  'home.hero', 'home.missions', 'home.stats',
  'nursery.hero', 'shop.hero', 'camping.hero', 'trainings.hero',
  'services.hero', 'farms.hero', 'partenariat.hero',
  'pisciculture.hero', 'apiculture.hero', 'transformation.hero', 'marche.hero',
  'footer.contacts', 'general.phones', 'general.announcement',
];
