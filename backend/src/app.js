import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import routes from './routes/index.js';
import { notFound } from './middlewares/notFound.middleware.js';
import { errorHandler } from './middlewares/error.middleware.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

/* ------------------------------------------------------------------ *
 *  Render (et la plupart des PaaS) placent l'API derrière un proxy :
 *  sans ce réglage, req.ip vaut toujours l'IP du proxy et les cookies
 *  "secure" / le rate-limiting se comportent mal.
 * ------------------------------------------------------------------ */
app.set('trust proxy', 1);
app.disable('x-powered-by');

/* ------------------------------------------------------------------ *
 *  CORS multi-origines
 *  FRONTEND_URL accepte une liste séparée par des virgules :
 *    FRONTEND_URL=https://oduc.vercel.app,https://oduc-git-main.vercel.app
 *  Les URL de prévisualisation Vercel du projet (oduc-*.vercel.app)
 *  sont autorisées automatiquement.
 * ------------------------------------------------------------------ */
const parseOrigins = (raw) =>
  String(raw || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

const configuredOrigins = parseOrigins(process.env.FRONTEND_URL);
const allowedOrigins = configuredOrigins.length
  ? configuredOrigins
  : ['http://localhost:5173', 'http://127.0.0.1:5173'];

// Prévisualisations Vercel : https://oduc-<hash>-<team>.vercel.app
const VERCEL_PREVIEW = /^https:\/\/oduc[a-z0-9-]*\.vercel\.app$/i;

app.use(
  cors({
    origin(origin, callback) {
      // Requêtes serveur à serveur (curl, Postman, health check Render) : pas d'Origin
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, '');
      if (allowedOrigins.includes(normalized)) return callback(null, true);
      if (VERCEL_PREVIEW.test(normalized)) return callback(null, true);
      // Origine inconnue : on n'ajoute pas les en-têtes CORS (le navigateur bloque)
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Content-Disposition', 'X-Oduc-Offline'],
    maxAge: 86400,
  })
);

app.use(
  express.json({
    limit: '10mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const isApiOffline = () =>
  ['true', '1', 'yes', 'on'].includes(String(process.env.API_OFFLINE || '').trim().toLowerCase());

app.use((req, res, next) => {
  if (!isApiOffline()) return next();
  if (req.path === '/api/health') {
    return res.status(200).json({ status: 'offline', siteOffline: true });
  }
  res.setHeader('X-Oduc-Offline', '1');
  return res.status(503).json({ success: false, siteOffline: true });
});

/* ------------------------------------------------------------------ *
 *  Images locales (mode de secours sans Cloudinary).
 *  Sur Render le disque est éphémère : ce dossier est régénéré à
 *  chaque déploiement. En production, activer Cloudinary.
 * ------------------------------------------------------------------ */
app.use(
  '/uploads',
  express.static(path.join(__dirname, '../uploads'), {
    maxAge: '7d',
    etag: true,
    fallthrough: true,
  })
);

app.use('/api', routes);

// Petit point d'entrée utile pour vérifier que le service tourne
app.get('/', (req, res) => {
  res.json({ service: 'Oduc API', status: 'ok', health: '/api/health' });
});

app.use(notFound);
app.use(errorHandler);

export default app;
