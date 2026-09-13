# Guide de déploiement — Oduc

Déploiement **Render** (API backend) + **Vercel** (frontend React) + **MongoDB Atlas** (base de données) + **Cloudinary** (images).

> Architecture cible :
>
> ```
> Navigateur
>    │
>    ├── https://oduc.vercel.app          → frontend statique (Vercel)
>    │        └── appels /api  ──┐
>    └── images /uploads ────────┴──►  https://oduc-api.onrender.com   (Render)
>                                            ├── MongoDB Atlas
>                                            └── Cloudinary (images)
> ```

---

## 0. Prérequis

| Élément | Détail |
| --- | --- |
| Dépôt GitHub | `https://github.com/jonass557/oduc` — branche `main` |
| Compte Render | <https://render.com> (plan gratuit suffisant) |
| Compte Vercel | <https://vercel.com> (plan Hobby) |
| Compte MongoDB Atlas | <https://cloud.mongodb.com> |
| Compte Cloudinary | <https://cloudinary.com> |

Le dépôt contient déjà :

- `render.yaml` (racine) → Blueprint Render prêt à l'emploi
- `frontend/vercel.json` → configuration SPA Vercel
- `backend/.env.example` et `frontend/.env.example` → modèles de configuration

---

## 1. MongoDB Atlas

### 1.1 Créer / récupérer le cluster

1. Aller sur <https://cloud.mongodb.com> → se connecter.
2. Le cluster **`oduc`** doit exister (`oduc.tpenyxt.mongodb.net`).
   Sinon : **Create** → *M0 Free* → région proche de Render (Frankfurt / Paris) → nom `oduc`.

### 1.2 Créer l'utilisateur de base de données

**Database Access** → **Add New Database User**

| Champ | Valeur |
| --- | --- |
| Authentication | Password |
| Username | `valdeslando15_db_user` |
| Password | *(celui fourni — utiliser « Edit Password » pour en générer un nouveau si perdu)* |
| Built-in Role | **Read and write to any database** |

### 1.3 Autoriser les IP de Render ⚠️ étape la plus souvent oubliée

**Network Access** → **Add IP Address** → **Allow Access from Anywhere** → `0.0.0.0/0`.

> Sans cela, Render ne peut pas joindre la base : l'API démarre mais toutes les
> requêtes renvoient une erreur `MongooseServerSelectionError`.
> Render n'ayant pas d'IP sortante fixe sur le plan gratuit, `0.0.0.0/0` est la
> seule option. La sécurité repose alors sur le mot de passe (long et aléatoire).

### 1.4 Chaîne de connexion finale

```
mongodb+srv://<UTILISATEUR>:<MOT_DE_PASSE>@oduc.tpenyxt.mongodb.net/oduc?retryWrites=true&w=majority&appName=oduc
```

> ⚠️ Le nom de la base (`oduc`, juste avant le `?`) est **obligatoire**. Sans lui,
> Mongoose écrit dans une base nommée `test`.
> C'est cette valeur complète qui va dans `MONGODB_URI` (Render + `backend/.env`).

---

## 2. Cloudinary (upload d'images)

Sur Render, **le disque est éphémère** : toute image envoyée sur `./uploads` est
perdue au redéploiement suivant. Cloudinary est donc la voie de production.

1. Aller sur <https://cloudinary.com/console>.
2. Récupérer dans **Dashboard → Product Environment Credentials** :
   - **Cloud name** → `CLOUDINARY_CLOUD_NAME`
   - **API Key** → `CLOUDINARY_API_KEY`
   - **API Secret** → `CLOUDINARY_API_SECRET`
3. Vérifier que ces clés sont actives (le backend les valide au démarrage).

> Le code bascule automatiquement :
> - **3 clés présentes** → `multer.memoryStorage()` + `cloudinary.uploader.upload_stream()` → URL `https://res.cloudinary.com/...`
> - **clés absentes** → écriture disque locale dans `backend/uploads/` (mode de secours)
>
> Aucune modification de code n'est nécessaire : c'est `isCloudinaryConfigured()`
> dans `backend/src/services/image.service.js` qui décide.

---

## 3. Déployer le backend sur Render

### 3.1 Méthode A — Blueprint automatique (recommandée)

1. <https://dashboard.render.com> → **New +** → **Blueprint**.
2. Connecter GitHub et choisir le dépôt **`jonass557/oduc`**.
3. Render détecte `render.yaml` à la racine et propose le service **`oduc-api`**.
4. Cliquer **Apply**. Render demande alors les variables marquées `sync: false`.

| Variable | Valeur à saisir |
| --- | --- |
| `MONGODB_URI` | `mongodb+srv://<UTILISATEUR>:<MOT_DE_PASSE>@oduc.tpenyxt.mongodb.net/oduc?retryWrites=true&w=majority&appName=oduc` |
| `BACKEND_URL` | `https://oduc-api.onrender.com` *(l'URL affichée par Render en haut du service — à confirmer après le 1er déploiement)* |
| `FRONTEND_URL` | `https://oduc.vercel.app` *(ou l'URL Vercel obtenue à l'étape 4)* |
| `CLOUDINARY_CLOUD_NAME` | *(voir étape 2)* |
| `CLOUDINARY_API_KEY` | *(voir étape 2)* |
| `CLOUDINARY_API_SECRET` | *(voir étape 2)* |

`JWT_SECRET` est généré automatiquement par Render (`generateValue: true`).

### 3.2 Méthode B — service manuel

**New +** → **Web Service** → dépôt `oduc` :

| Réglage | Valeur |
| --- | --- |
| Name | `oduc-api` |
| Region | Frankfurt |
| Branch | `main` |
| **Root Directory** | `backend` |
| Runtime | Node |
| Build Command | `npm ci --omit=dev` |
| Start Command | `node server.js` |
| Health Check Path | `/api/health` |
| Instance Type | Free |

Puis **Environment → Add Environment Variable** pour chaque ligne du tableau 3.1,
plus :

| Variable | Valeur |
| --- | --- |
| `NODE_VERSION` | `22.17.0` |
| `NODE_ENV` | `production` |
| `JWT_EXPIRES_IN` | `7d` |
| `CLOUDINARY_FOLDER` | `oduc` |
| `WHATSAPP_NUMBER` | `225680404921` |

> **Ne pas définir `PORT`** : Render l'injecte lui-même.

### 3.3 Vérifier le déploiement

Ouvrir `https://oduc-api.onrender.com/api/health`. Réponse attendue :

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "database": { "connected": true, "state": "connectée" }
  }
}
```

- `"connected": false` → revoir **Network Access** dans Atlas (étape 1.3).
- Page blanche / `Cannot GET` → mauvais *Root Directory* ou *Start Command*.

### 3.4 Peupler la base (données de démonstration)

Une fois `database.connected: true` :

**Render Dashboard → oduc-api → Shell** (onglet *Shell*), puis :

```bash
npm run seed
```

Le script est **idempotent** : il peut être relancé sans créer de doublons.

Comptes de démonstration créés :

| Rôle | Email | Mot de passe |
| --- | --- | --- |
| Admin | `admin@oduc.com` | `admin123456` |
| Client | `awa.traore@example.com` | `client123456` |

> ⚠️ Ces comptes de démonstration ont des mots de passe faibles : à supprimer
> ou à changer avant toute mise en production réelle.

---

## 4. Déployer le frontend sur Vercel

1. <https://vercel.com/new> → **Import Git Repository** → `jonass557/oduc`.
2. Réglages du projet :

| Réglage | Valeur |
| --- | --- |
| Framework Preset | **Vite** |
| **Root Directory** | `frontend` ← *cliquer « Edit » et sélectionner le dossier* |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm ci` |

3. **Environment Variables** — ajouter avant de déployer :

| Nom | Valeur | Environnements |
| --- | --- | --- |
| `VITE_API_URL` | `https://oduc-api.onrender.com/api` | Production, Preview, Development |
| `VITE_WHATSAPP_NUMBER` | `225680404921` | Production, Preview, Development |

> `VITE_API_URL` doit pointer vers **Render**, pas vers Vercel.
> C'est aussi cette valeur qui permet de reconstruire les URL d'images
> (`frontend/src/lib/assetUrl.js` retire le suffixe `/api` pour retrouver
> l'origine `https://oduc-api.onrender.com`).

4. **Deploy**. Vercel fournit une URL du type `https://oduc.vercel.app`.

---

## 5. Relier les deux (à faire une fois les deux URL connues)

| Où | Variable | Valeur |
| --- | --- | --- |
| Render → `oduc-api` → Environment | `BACKEND_URL` | `https://oduc-api.onrender.com` |
| Render → `oduc-api` → Environment | `FRONTEND_URL` | `https://oduc.vercel.app` |
| Vercel → projet → Settings → Environment Variables | `VITE_API_URL` | `https://oduc-api.onrender.com/api` |

Après modification d'une variable :

- **Render** → redéploie automatiquement (ou *Manual Deploy → Deploy latest commit*).
- **Vercel** → *Deployments → ⋯ → Redeploy* (les variables `VITE_*` sont
  inlinées **au build** : un simple redémarrage ne suffit pas).

`FRONTEND_URL` accepte **plusieurs origines** séparées par des virgules — utile
pour les prévisualisations Vercel :

```
FRONTEND_URL=https://oduc.vercel.app,https://oduc-git-main-jonass557.vercel.app
```

Les domaines `https://oduc-*.vercel.app` sont de toute façon autorisés
automatiquement par le middleware CORS.

---

## 6. Checklist de vérification finale

- [ ] `https://oduc-api.onrender.com/api/health` → `"connected": true`
- [ ] `https://oduc-api.onrender.com/api/products` → liste JSON non vide
- [ ] `https://oduc.vercel.app` → page d'accueil affichée avec les images
- [ ] `https://oduc.vercel.app/boutique` → produits + vignettes visibles
- [ ] Rafraîchir `https://oduc.vercel.app/boutique` (F5) → **pas de 404** (rewrite SPA)
- [ ] Connexion admin (`admin@oduc.com`) → accès à `/admin`
- [ ] Upload d'une image dans **Admin → Produits → Modifier → Visuel** → l'URL retournée commence par `https://res.cloudinary.com/`
- [ ] Console navigateur (F12) → aucune erreur CORS ni 404 sur `/uploads/...`

---

## 7. Dépannage

### Erreur CORS dans la console

```
Access to XMLHttpRequest at '...' has been blocked by CORS policy
```

→ `FRONTEND_URL` sur Render ne contient pas l'origine exacte du navigateur.
Attention : `https://oduc.vercel.app` ≠ `https://www.oduc.vercel.app`.
Ajouter l'origine fautive puis redéployer.

### Les images ne s'affichent pas (icône cassée)

→ `VITE_API_URL` sur Vercel est vide ou pointe vers le mauvais domaine.
Vérifier dans **F12 → Network** que la requête part bien vers
`https://oduc-api.onrender.com/uploads/...` et non vers `https://oduc.vercel.app/uploads/...`.
Corriger puis **Redeploy** (pas seulement Restart).

### `querySrv ECONNREFUSED` / `MongooseServerSelectionError`

→ L'IP de Render n'est pas autorisée dans **Atlas → Network Access**.
Ajouter `0.0.0.0/0`.

### Le service Render est lent au premier appel

→ Comportement normal du plan **Free** : le service s'endort après 15 minutes
d'inactivité et met ~50 s à se réveiller. Passer au plan *Starter* supprime ce délai.

### Les images uploadées disparaissent après un redéploiement

→ Les clés `CLOUDINARY_*` ne sont pas définies sur Render : les fichiers partent
sur le disque éphémère. Renseigner les trois clés (étape 2).

### `npm ci` échoue sur Render

→ `package-lock.json` doit être à jour dans `backend/`. En local :
`cd backend && npm install` puis commit du lockfile.

---

## 8. Récapitulatif des variables

### Backend (Render)

| Variable | Obligatoire | Exemple |
| --- | --- | --- |
| `MONGODB_URI` | ✅ | `mongodb+srv://…/oduc?retryWrites=true&w=majority&appName=oduc` |
| `BACKEND_URL` | ✅ | `https://oduc-api.onrender.com` |
| `FRONTEND_URL` | ✅ | `https://oduc.vercel.app` |
| `JWT_SECRET` | ✅ | *généré par Render* (≥ 32 caractères) |
| `JWT_EXPIRES_IN` | ➖ | `7d` |
| `NODE_ENV` | ✅ | `production` |
| `NODE_VERSION` | ➖ | `22.17.0` |
| `CLOUDINARY_CLOUD_NAME` | ✅ | `dq2…` |
| `CLOUDINARY_API_KEY` | ✅ | `822…` |
| `CLOUDINARY_API_SECRET` | ✅ | *(secret)* |
| `CLOUDINARY_FOLDER` | ➖ | `oduc` |
| `UPLOADS_BASE_URL` | ➖ | *(vide → `${BACKEND_URL}/uploads`)* |
| `WHATSAPP_NUMBER` | ➖ | `225680404921` |

### Frontend (Vercel)

| Variable | Obligatoire | Exemple |
| --- | --- | --- |
| `VITE_API_URL` | ✅ | `https://oduc-api.onrender.com/api` |
| `VITE_MEDIA_URL` | ➖ | *(vide → déduit de `VITE_API_URL`)* |
| `VITE_WHATSAPP_NUMBER` | ➖ | `225680404921` |

---

## 9. Sécurité — à faire sans attendre

1. **Révoquer le token GitHub** partagé en clair : *GitHub → Settings → Developer
   settings → Personal access tokens* → **Revoke**. En générer un nouveau.
2. **Changer le mot de passe Atlas** s'il a circulé en clair (Atlas → Database
   Access → *Edit* → *Edit Password*), puis mettre à jour `MONGODB_URI` sur Render.
3. `backend/.env` et `frontend/.env` ne sont **jamais** versionnés
   (`.gitignore`). Ne jamais les forcer avec `git add -f`.
