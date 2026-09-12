# Plan de travail — Plateforme Oduc

Plateforme professionnelle full-stack : **présentation des services + boutique e-commerce**.

## Stack technique

| Couche   | Technologies                                                                       |
|----------|------------------------------------------------------------------------------------|
| Frontend | React, Vite, Tailwind CSS, shadcn/ui, React Router, Axios, React Hook Form, Zod, Lucide |
| Backend  | Node.js, Express, MongoDB/Mongoose, JWT, bcrypt, multer, Cloudinary (prêt, non configuré) |
| Paiement | Mobile Money (extensible) + paiement à la livraison                                 |
| Contact  | WhatsApp (numéro à configurer) + formulaire de contact                              |

## Palette de couleurs (extraite de oduc.jpg)

| Rôle           | Hex       | Usage                                            |
|----------------|-----------|--------------------------------------------------|
| Primaire       | `#0B9D90` | Boutons, liens, titres, header, focus             |
| Primaire foncé | `#0FA194` | États au survol / actifs                          |
| Primaire clair | `#1EACA0` | Bordures, éléments secondaires                    |
| Menthe claire  | `#8EFBF5` | Fonds d'accent, hover de cartes                   |
| Gris neutre    | `#DCD6D8` | Séparateurs, fonds alternés                       |
| Blanc          | `#FFFFFF` | Fonds de base                                     |
| Texte foncé    | `#0D2F2C` | Texte principal, contraste élevé                  |

Le thème est décliné en variables CSS et étendu dans la config Tailwind
(`brand.*`, tokens shadcn `--primary`, `--accent`, etc.). Appliqué à **toutes** les pages.

---

## Architecture des dossiers

```
Oduc projet/
├── frontend/                  # React + Vite + Tailwind + shadcn/ui
│   ├── .env.example
│   ├── vite.config.js         # alias @, proxy /api -> backend
│   ├── tailwind.config.js     # thème oduc + tokens shadcn
│   ├── components.json        # config shadcn/ui
│   └── src/
│       ├── main.jsx           # montage React + router
│       ├── App.jsx            # Provider + routes
│       ├── index.css          # variables CSS du thème
│       ├── lib/               # utils, api (axios)
│       ├── components/        # composants partagés + ui/
│       ├── layouts/           # layout public, layout admin
│       └── pages/             # pages du site + pages admin
└── backend/                   # Node + Express + Mongoose
    ├── .env.example
    ├── server.js              # point d'entrée
    └── src/
        ├── app.js             # routers, middlewares globaux
        ├── config/db.js       # connexion MongoDB
        ├── controllers/       # logique métier
        ├── models/            # schémas Mongoose
        ├── routes/            # définition des routes
        ├── middlewares/       # auth, admin, upload, erreurs
        ├── utils/             # ApiError, ApiResponse, etc.
        ├── services/          # logique métier réutilisable
        └── validations/       # schémas Zod
```

## Étape 1 — Architecture et initialisation  ✅
- [x] Plan de travail global
- [x] Palette de couleurs extraite de `oduc.jpg`
- [x] Backend : structure Express + Mongoose + route de test
- [x] Frontend : Vite + React + Tailwind + shadcn/ui + thème oduc
- [x] .env.example (frontend + backend)
- [x] Première page fonctionnelle (Accueil + test API)
- [x] Vérifier la communication frontend/backend

## Étape 2 — Modèles de données & API de base  ✅
- [x] Models Mongoose : User, Service, Category, Product, Order, ContactMessage
- [x] CRUD Services, Catégories, Produits
- [x] Validation Zod côté backend

## Étape 3 — Authentification & sécurité  ✅
- [x] Inscription / connexion JWT + bcrypt
- [x] Middleware `auth` et `admin`
- [x] Protection des routes admin

## Étape 4 — Site public  ✅
- [x] Layout public (header, footer, navigation responsive)
- [x] Pages Accueil, Services, Détail service
- [x] Boutique, produits par catégorie, détail produit, recherche
- [x] Panier et checkout (Mobile Money + livraison)
- [x] Contact (formulaire + WhatsApp), À propos, FAQ
- [x] Inscription / connexion utilisateur, mes commandes

## Étape 5 — Dashboard administrateur  ✅
- [x] Layout admin (sidebar)
- [x] Gestion services, catégories, produits (upload local / Cloudinary)
- [x] Gestion commandes (statuts) et statistiques
- [x] Gestion des utilisateurs et infos entreprise

## Étape 6 — Qualité et livraison  (EN COURS)
- [x] États loading / empty / erreurs + toasts
- [x] Builds de production frontend + backend
- [x] Script de seed complet (catégories, services, produits, utilisateurs, commandes, messages)
- [ ] Configurer Cloudinary pour l'upload d'images
- [x] Renseigner le numéro WhatsApp (WHATSAPP_NUMBER)
- [ ] Tests des parcours critiques
- [ ] Documentation d'utilisation

## Étape 7 — Design premium & animations  ✅
- [x] Design system dans `src/index.css` (keyframes, utilitaires, reduced-motion)
- [x] Composants d'animation réutilisables : `Reveal`, `CountUp`, `SectionHeading`, `PageHero`, `ScrollProgress`
- [x] Header glassy réactif au défilement, menu mobile animé, barre de progression
- [x] Refonte de la page d'accueil (hero animé, marquee, services & produits en vedette, statistiques, témoignages)
- [x] Toutes les pages publiques harmonisées (cartes, filtres, accordéon FAQ, formulaires)
- [x] Tableau de bord admin animé (compteurs, barres de progression)
- [x] Pages d'administration CRUD harmonisées (listes, filtres, formulaires, dialogue de confirmation)
- [x] Palette de couleurs d'origine conservée à l'identique

### Données de démonstration (`npm run seed`)
- 6 catégories · 8 services · 25 produits · 8 commandes · 5 messages de contact
- Visuels SVG on-brand générés dans `backend/uploads/seed/`
- Seed idempotent : relançable sans créer de doublons

---

## Comptes de démonstration (après `npm run seed`)

| Rôle  | Email                    | Mot de passe   |
|-------|--------------------------|----------------|
| Admin | admin@oduc.com           | admin123456    |
| Client| awa.traore@example.com   | client123456   |
| Client| jean.kouassi@example.com | client123456   |
| Client| fatou.diallo@example.com | client123456   |
