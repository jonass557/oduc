import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const isCloudinaryConfigured = () =>
  Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/** Dossier Cloudinary cible (par défaut : « oduc »). */
export const getCloudinaryFolder = () => process.env.CLOUDINARY_FOLDER || 'oduc';

/** Base absolue des images servies localement, sans slash final. */
export const getUploadsBaseUrl = () =>
  (process.env.UPLOADS_BASE_URL || `${process.env.BACKEND_URL || 'http://localhost:5000'}/uploads`).replace(/\/+$/, '');

/**
 * Transforme une valeur d'image en URL exploitable par le navigateur.
 *  - URL absolue (http/https) ou data:  -> inchangée
 *  - chemin déjà préfixé (« /uploads/seed/x.svg ») -> réécrit sur la base absolue
 *  - simple nom de fichier (« x.svg »)  -> ajouté à la base
 * Indispensable quand le frontend est hébergé sur un autre domaine que l'API.
 */
export const toUploadsUrl = (filename) => {
  if (!filename) return '';
  const value = String(filename).trim();
  if (!value) return '';
  if (/^(https?:)?\/\//i.test(value) || value.startsWith('data:') || value.startsWith('blob:')) return value;
  const base = getUploadsBaseUrl();
  if (value.startsWith('/uploads/')) return `${base}${value.slice('/uploads'.length)}`;
  return `${base}/${value.replace(/^\/+/, '')}`;
};

export const uploadsDir = () => path.join(__dirname, '../../uploads');

export const uploadBufferToCloudinary = (
  buffer,
  folder = getCloudinaryFolder(),
  mimetype = 'image',
  allowedFormats = ['jpg', 'png', 'webp', 'gif']
) =>
  new Promise((resolve, reject) => {
    const isPdf = mimetype === 'application/pdf';
    const options = {
      folder,
      resource_type: isPdf ? 'raw' : 'auto',
    };
    if (isPdf) {
      options.public_id = `doc-${Date.now()}-${Math.round(Math.random() * 1e6)}.pdf`;
    } else if (Array.isArray(allowedFormats) && allowedFormats.length > 0) {
      options.allowed_formats = allowedFormats;
    }
    const stream = cloudinary.uploader.upload_stream(
      options,
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(buffer);
  });

export default {
  getUploadsBaseUrl,
  getCloudinaryFolder,
  toUploadsUrl,
  uploadsDir,
  uploadBufferToCloudinary,
  isCloudinaryConfigured,
};
