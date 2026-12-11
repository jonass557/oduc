import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const IMAGE_DIR = path.join(__dirname, '../uploads/seed');

/* Palette Oduc (extraite de oduc.jpg) — les visuels seed restent on-brand. */
const BRAND = {
  primary: '#0B9D90',
  primaryDark: '#0FA194',
  primaryLight: '#1EACA0',
  mint: '#8EFBF5',
  mintSoft: '#D0F6F2',
  dark: '#0D2F2C',
};

const GRADIENTS = [
  [BRAND.primary, BRAND.mint],
  [BRAND.dark, BRAND.primary],
  [BRAND.primaryDark, BRAND.mintSoft],
  [BRAND.dark, BRAND.primaryLight],
  [BRAND.primaryLight, BRAND.mint],
  [BRAND.primary, BRAND.mintSoft],
];

export const slugify = (value) =>
  String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

const escapeXml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const initialsOf = (value) =>
  String(value)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

const truncate = (value, max) => {
  const text = String(value);
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

export const buildSvg = ({ label, initials, from, to, width, height, fontSize }) => {
  const cx = width / 2;
  const cy = height / 2;
  const ring = Math.min(width, height);
  const labelSize = Math.round(ring * 0.042);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(label)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/>
      <stop offset="1" stop-color="${to}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.78" cy="0.16" r="0.95">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <g fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2">
    <circle cx="${(width * 0.82).toFixed(1)}" cy="${(height * 0.2).toFixed(1)}" r="${(ring * 0.16).toFixed(1)}"/>
    <circle cx="${(width * 0.82).toFixed(1)}" cy="${(height * 0.2).toFixed(1)}" r="${(ring * 0.24).toFixed(1)}"/>
    <circle cx="${(width * 0.16).toFixed(1)}" cy="${(height * 0.86).toFixed(1)}" r="${(ring * 0.2).toFixed(1)}"/>
  </g>
  <rect width="${width}" height="${height}" fill="url(#glow)"/>
  <circle cx="${cx}" cy="${cy}" r="${(ring * 0.19).toFixed(1)}" fill="#ffffff" fill-opacity="0.16"/>
  <circle cx="${cx}" cy="${cy}" r="${(ring * 0.19).toFixed(1)}" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2"/>
  <text x="${cx}" y="${(cy + fontSize * 0.35).toFixed(1)}" text-anchor="middle" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="${fontSize}" font-weight="800" fill="#ffffff" letter-spacing="2">${escapeXml(initials)}</text>
  <text x="${cx}" y="${(height - labelSize * 1.4).toFixed(1)}" text-anchor="middle" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="${labelSize}" font-weight="600" fill="#ffffff" fill-opacity="0.94">${escapeXml(truncate(label, 30))}</text>
</svg>
`;
};

export const writeImage = (filename, options) => {
  fs.writeFileSync(path.join(IMAGE_DIR, filename), buildSvg(options), 'utf8');
  return `/uploads/seed/${filename}`;
};

/**
 * Génère les visuels de démonstration et renseigne `image` / `fileUrl` sur chaque élément.
 * @param {{ products?: Array, services?: Array, banners?: Array, tickets?: Array }} data
 * @returns {{ products: number, services: number, banners: number, tickets: number, dir: string }}
 */
export const generateImages = ({ products = [], services = [], banners = [], tickets = [] } = {}) => {
  fs.mkdirSync(IMAGE_DIR, { recursive: true });

  products.forEach((product, index) => {
    const [from, to] = GRADIENTS[index % GRADIENTS.length];
    product.image = writeImage(`${slugify(product.sku)}.svg`, {
      label: product.name,
      initials: initialsOf(product.name),
      from,
      to,
      width: 800,
      height: 800,
      fontSize: 150,
    });
  });

  services.forEach((service, index) => {
    const [from, to] = GRADIENTS[(index + 2) % GRADIENTS.length];
    service.image = writeImage(`service-${slugify(service.name)}.svg`, {
      label: service.name,
      initials: initialsOf(service.name),
      from,
      to,
      width: 1200,
      height: 675,
      fontSize: 150,
    });
  });

  banners.forEach((banner, index) => {
    const [from, to] = GRADIENTS[(index + 1) % GRADIENTS.length];
    banner.fileUrl = writeImage(`banner-${slugify(banner.title)}.svg`, {
      label: banner.title,
      initials: initialsOf(banner.title) || 'OC',
      from,
      to,
      width: 1280,
      height: 600,
      fontSize: 140,
    });
  });

  tickets.forEach((ticket, index) => {
    const [from, to] = GRADIENTS[(index + 3) % GRADIENTS.length];
    ticket.image = writeImage(`ticket-${slugify(ticket.title)}.svg`, {
      label: ticket.title,
      initials: initialsOf(ticket.tier || ticket.title) || 'VIP',
      from,
      to,
      width: 900,
      height: 560,
      fontSize: 130,
    });
  });

  return {
    products: products.length,
    services: services.length,
    banners: banners.length,
    tickets: tickets.length,
    dir: IMAGE_DIR,
  };
};
