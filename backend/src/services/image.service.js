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

export const getUploadsBaseUrl = () =>
  process.env.UPLOADS_BASE_URL || `${process.env.BACKEND_URL || 'http://localhost:5000'}/uploads`;

export const toUploadsUrl = (filename) => {
  if (!filename) return '';
  if (/^https?:\/\//.test(filename)) return filename;
  return `${getUploadsBaseUrl()}/${filename}`;
};

export const uploadsDir = () => path.join(__dirname, '../../uploads');

export const uploadBufferToCloudinary = (buffer, folder = 'oduc', mimetype = 'image') =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'auto', allowed_formats: ['jpg', 'png', 'webp', 'gif'] },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(buffer);
  });

export default {
  getUploadsBaseUrl,
  toUploadsUrl,
  uploadsDir,
  uploadBufferToCloudinary,
  isCloudinaryConfigured,
};