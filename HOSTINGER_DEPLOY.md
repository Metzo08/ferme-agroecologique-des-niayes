# 🚀 Déploiement sur Hostinger — Ferme Agroécologique des Niayes

Cette plateforme se compose de **deux parties** :

| Partie | Techno | Où l'héberger |
|---|---|---|
| Site visiteur (React/Vite, dossier `dist/`) | Statique | Hébergement mutualisé Hostinger (hPanel) |
| API (serveur Express + PostgreSQL) | Node.js | Un hôte Node.js : Render, Railway, VPS Hostinger… |

> ⚠️ Un hébergement mutualisé Hostinger classique **ne peut pas exécuter le serveur Node.js** (`server/index.js`).
> L'API doit tourner sur un service Node.js (gratuit chez Render — le projet est déjà configuré pour, cf. `.env.example`).

---

## Étape 1 — Déployer l'API Node.js (Render ou VPS)

1. Créez une base PostgreSQL (Render Postgres gratuit, ou Hostinger VPS).
2. Sur Render : « New Web Service » → connectez le dépôt GitHub `Metzo08/ferme-agroecologique-des-niayes`.
   - **Build command :** `npm install`
   - **Start command :** `node server/index.js`
3. Définissez les variables d'environnement (copie de `.env.example`) :
   - `DATABASE_URL` (URL PostgreSQL de la base)
   - `DATABASE_SSL=true` (sur Render)
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD` (identifiants admin)
   - `JWT_SECRET` (générer : `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)
   - `CORS_ORIGIN=https://votre-domaine.com` (domaine Hostinger)
   - `VITE_API_URL` n'est utilisé que par le front (étape 2)
4. Au premier démarrage, initialisez la base :
   ```
   npm run db:setup   # crée les tables
   npm run db:seed    # données de départ (optionnel)
   ```
5. Notez l'URL de l'API, ex. `https://ferme-niayes-api.onrender.com`.

## Étape 2 — Construire le site et le déployer sur Hostinger (hPanel / FTP)

1. Créez un fichier `.env` à la racine du projet :
   ```
   VITE_API_URL=https://ferme-niayes-api.onrender.com
   ```
2. Construisez le site :
   ```
   npm install
   npm run build
   ```
   Le dossier `dist/` contient le site prêt à publier.
3. Dans hPanel → **Gestionnaire de fichiers**, ouvrez `public_html` :
   - Supprimez les fichiers par défaut (default.php…)
   - Téléversez **tout le contenu de `dist/`** (y compris le fichier `.htaccess` fourni à la racine du dépôt — renommez-le si besoin pour qu'il soit visible).
   - Le fichier `.htaccess` fourni gère le routage React (SPA) et la compression/gzip.

Avec **FileZilla** (FTP) : hPanel → FTP → récupérez hôte/identifiants → glissez le contenu de `dist/` dans `public_html`.

## Étape 3 — Vérifier

- `https://votre-domaine.com` → le site s'affiche.
- `https://ferme-niayes-api.onrender.com/api/health` → `{"ok":true}`.
- Connexion admin → onglet **« Contenus du site »** : modifiez un texte/une image, vérifiez que la page publique se met à jour.

## Mises à jour ultérieures

```
git pull            # récupérer les dernières modifications
npm run build       # reconstruire
```
Puis retéléversez le contenu de `dist/` sur Hostinger. L'API se redéploie automatiquement sur Render à chaque `git push` (si configurée avec auto-deploy).

## Alternative : VPS Hostinger (tout sur le même serveur)

Si vous disposez d'un **VPS Hostinger**, vous pouvez héberger l'API directement :
1. SSH → installer Node.js 20+, PostgreSQL, Nginx.
2. `git clone https://github.com/Metzo08/ferme-agroecologique-des-niayes.git`
3. `npm install && npm run build && npm run db:setup`
4. Lancer l'API avec `pm2 start server/index.js` (port 3000) + reverse proxy Nginx servant `dist/` en statique et `/api` vers Node.
