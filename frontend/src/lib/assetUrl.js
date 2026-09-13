/**
 * Résolution des URL d'images.
 *
 * Le backend stocke parfois des chemins relatifs (« /uploads/seed/x.svg »).
 * Quand le frontend est hébergé sur un autre domaine que l'API (Vercel vs
 * Render), un chemin relatif est résolu contre le domaine du frontend et
 * renvoie une 404. `assetUrl()` réécrit ces chemins vers l'origine de l'API.
 *
 * Ordre de priorité :
 *   1. VITE_MEDIA_URL        (origine dédiée aux médias, ex. CDN)
 *   2. VITE_API_URL          (on retire le suffixe « /api »)
 *   3. chaîne vide           (en dev : chemin relatif, géré par le proxy Vite)
 */

const stripTrailingSlash = (value) => String(value || '').replace(/\/+$/, '');

const API_URL = stripTrailingSlash(import.meta.env.VITE_API_URL);
const MEDIA_ORIGIN = stripTrailingSlash(
  import.meta.env.VITE_MEDIA_URL || API_URL.replace(/\/api$/i, '')
);

/** Vrai pour une URL déjà absolue ou embarquée. */
const isAbsolute = (value) => /^(https?:)?\/\//i.test(value) || value.startsWith('data:') || value.startsWith('blob:');

/**
 * @param {string} [value] valeur brute renvoyée par l'API (chemin ou URL)
 * @returns {string} URL directement utilisable dans un attribut `src`
 */
export const assetUrl = (value) => {
  if (!value) return '';
  const url = String(value).trim();
  if (!url) return '';
  if (isAbsolute(url)) return url;
  if (!MEDIA_ORIGIN) return url; // dev : le proxy Vite sert /uploads
  return `${MEDIA_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};

export default assetUrl;
