# Oduc

Site vitrine + boutique en ligne pour **Oduc**, avec un espace d'administration complet.

Application full-stack : catalogue de services et de produits, panier, commandes,
messagerie de contact, et back-office de gestion (CRUD services, catégories,
produits, commandes, utilisateurs).

---

## Stack technique

| Côté | Technologies |
|------|--------------|
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4, shadcn/ui (Radix + CVA), react-hook-form + Zod, Axios |
| Backend | Node.js, Express 5, Mongoose 9 (ESM), JWT (bcryptjs), Zod, Multer |
| Base de données | MongoDB (Atlas ou local) |
| Médias | Cloudinary (optionnel) ou stockage local |

---

## Structure du projet

```
Oduc projet/
├── backend/
│   ├── scripts/
│   │   ├── seed.js            # jeu de données de démonstration (idempotent)
│   │   └── seedImages.js      # génération des visuels SVG on-brand
│   ├── src/
│   │   ├── config/            # connexion base de données
│   │   ├── controllers/
│   │   ├── middlewares/       # auth, admin, upload, gestion d'erreurs
│   │   ├── models/
│   │   ├── routes/
│   │   └── services/
│   ├── server.js
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/        # UI (ui/, admin/, layout/) + animations
│   │   ├── contexts/          # Auth, Panier, Toast
│   │   ├── hooks/
│   │   ├── layouts/           # PublicLayout, AdminLayout
│   │   ├── lib/
│   │   ├── pages/             # pages publiques + pages/admin/
│   │   └── index.css          # design system (tokens, keyframes, utilitaires)
│   ├── vite.config.js
│   └── .env.example
├── PLAN_DE_TRAVAIL.md         # plan du projet et suivi des étapes
├── DEPLOIEMENT.md             # guide de déploiement Render + Vercel
├── render.yaml                # Blueprint Render (API backend)
└── oduc.jpg                   # référence de la charte graphique
```

---

## Démarrage

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # puis renseigner les variables
npm run dev               # http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev               # http://localhost:5173
```

Le serveur de développement redirige `/api` et `/uploads` vers le backend.
La cible est surchargeable si le port 5000 est déjà utilisé :

```bash
VITE_API_TARGET=http://localhost:5001 npm run dev
```

---

## Variables d'environnement

`backend/.env` (voir `backend/.env.example`) :

| Variable | Rôle |
|----------|------|
| `PORT` | Port du serveur API (défaut `5000`) |
| `MONGODB_URI` | Chaîne de connexion MongoDB |
| `FRONTEND_URL` | Origine autorisée par CORS |
| `JWT_SECRET` | Clé de signature des jetons |
| `JWT_EXPIRES_IN` | Durée de vie des jetons |
| `NODE_ENV` | `development` / `production` |
| `BACKEND_URL` | URL publique du backend (construit les URL absolues des images) |
| `UPLOADS_BASE_URL` | Base des images locales (défaut : `${BACKEND_URL}/uploads`) |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | Identifiants Cloudinary (recommandé en production) |
| `CLOUDINARY_FOLDER` | Dossier Cloudinary cible (défaut `oduc`) |
| `WHATSAPP_NUMBER` | Numéro affiché sur le site |

`FRONTEND_URL` accepte plusieurs origines séparées par des virgules, et les
domaines de prévisualisation `https://oduc-*.vercel.app` sont autorisés
automatiquement.

`frontend/.env` (voir `frontend/.env.example`) :

| Variable | Rôle |
|----------|------|
| `VITE_API_URL` | URL de l'API (défaut `/api`, proxifié en dev) |
| `VITE_MEDIA_URL` | Origine des images (défaut : déduite de `VITE_API_URL`) |
| `VITE_WHATSAPP_NUMBER` | Numéro WhatsApp côté client |

> Le fichier `.env` n'est jamais versionné. Seuls les `.env.example` le sont,
> avec des valeurs d'exemple.

---

## Données de démonstration

```bash
cd backend
npm run seed
```

Le script est **idempotent** : il recherche chaque entité par sa clé unique
(slug, SKU, e-mail, numéro de commande) avant insertion. Le relancer ne crée
donc aucun doublon.

Contenu généré :

- 6 catégories
- 8 services
- 25 produits
- 4 utilisateurs (1 administrateur + 3 clients)
- 8 commandes à statuts variés
- 5 messages de contact
- 33 visuels SVG générés dans `backend/uploads/seed/`

### Comptes de démonstration

| Rôle | Email | Mot de passe |
|------|-------|--------------|
| Admin | `admin@oduc.com` | `admin123456` |
| Client | `awa.traore@example.com` | `client123456` |
| Client | `jean.kouassi@example.com` | `client123456` |
| Client | `fatou.diallo@example.com` | `client123456` |

> Ces comptes sont créés uniquement par le script de seed, à des fins de
> démonstration locale.

---

## Scripts npm

### Backend

| Commande | Description |
|----------|-------------|
| `npm run dev` | Démarre l'API avec rechargement à chaud |
| `npm start` | Démarre l'API |
| `npm run seed` | Injecte les données de démonstration |

### Frontend

| Commande | Description |
|----------|-------------|
| `npm run dev` | Serveur de développement Vite |
| `npm run build` | Build de production |
| `npm run preview` | Prévisualise le build |

---

## Déploiement

Le projet est prêt pour un déploiement **Render** (backend) + **Vercel** (frontend) :

- `render.yaml` — Blueprint Render (build, start, health check, variables)
- `frontend/vercel.json` — configuration SPA (rewrites, cache, en-têtes)
- `DEPLOIEMENT.md` — **guide pas à pas complet** (Atlas, Cloudinary, Render, Vercel, dépannage)

---

## Charte graphique

Les couleurs d'origine sont conservées à l'identique et centralisées dans
`frontend/src/index.css` :

| Rôle | Valeur |
|------|--------|
| Primaire | `#0B9D90` |
| Primaire foncé | `#0FA194` |
| Primaire clair | `#1EACA0` |
| Menthe claire | `#8EFBF5` |
| Gris neutre | `#DCD6D8` |
| Blanc | `#FFFFFF` |
| Texte foncé | `#0D2F2C` |

Le design system définit également les animations réutilisables
(`.reveal`, `.card-lift`, `.text-gradient`, `.glass`, `.marquee`, `.shine`,
`.stagger-*`), avec prise en charge de `prefers-reduced-motion`.

---

## Licence

Projet privé — tous droits réservés.
