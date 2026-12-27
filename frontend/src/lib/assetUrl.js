/**
 * Résolution des URL d'images.
 *
 * Le backend stocke parfois des chemins relatifs (« /uploads/seed/x.svg »)
 * ou des URL absolues pointant vers https://oduc-api.onrender.com/uploads/...
 * Sur Vercel (*.vercel.app), les chemins /uploads/... passent par le proxy
 * same-origin configuré dans vercel.json afin de rester accessibles même si
 * le réseau mobile bloque ou ralentit l'accès direct à onrender.com.
 */

const stripTrailingSlash = (value) => String(value || '').replace(/\/+$/, '');

const API_URL = stripTrailingSlash(import.meta.env.VITE_API_URL);
const MEDIA_ORIGIN = stripTrailingSlash(
  import.meta.env.VITE_MEDIA_URL || API_URL.replace(/\/api$/i, '')
);
const RENDER_UPLOADS_ORIGIN = /^https:\/\/oduc-api\.onrender\.com(?=\/uploads\/)/i;

const isVercelHosted = () =>
  typeof window !== 'undefined' && /\.vercel\.app$/i.test(window.location.hostname);

/** Vrai pour une URL déjà absolue ou embarquée. */
const isAbsolute = (value) =>
  /^(https?:)?\/\//i.test(value) || value.startsWith('data:') || value.startsWith('blob:');

/**
 * @param {string} [value] valeur brute renvoyée par l'API (chemin ou URL)
 * @returns {string} URL directement utilisable dans un attribut `src`
 */
export const assetUrl = (value) => {
  if (!value) return '';
  const url = String(value).trim();
  if (!url) return '';

  if (isVercelHosted() && RENDER_UPLOADS_ORIGIN.test(url)) {
    return url.replace(RENDER_UPLOADS_ORIGIN, '');
  }

  if (isAbsolute(url)) return url;

  if (isVercelHosted() && url.startsWith('/uploads/')) {
    return url;
  }

  if (!MEDIA_ORIGIN) return url; // dev : le proxy Vite sert /uploads
  return `${MEDIA_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};

export default assetUrl;
