import { Router } from 'express';
import { auth, admin } from '../middlewares/auth.middleware.js';
import upload, { uploadMedia } from '../middlewares/upload.middleware.js';
import {
  toUploadsUrl,
  uploadBufferToCloudinary,
  isCloudinaryConfigured,
  getCloudinaryFolder,
} from '../services/image.service.js';
import { ok } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = Router();

const detectFileType = (mimetype = '') => {
  if (mimetype.startsWith('video/')) return 'video';
  if (mimetype === 'application/pdf') return 'pdf';
  return 'image';
};

router.post('/', auth, admin, upload.single('image'), asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, statusCode: 400, message: 'Aucun fichier reçu' });

  if (isCloudinaryConfigured()) {
    const result = await uploadBufferToCloudinary(req.file.buffer);
    return ok(res, { url: result.secure_url, publicId: result.public_id }, 'Image téléversée sur Cloudinary');
  }

  ok(res, { url: toUploadsUrl(req.file.filename), filename: req.file.filename }, 'Image téléversée');
}));

router.post('/media', auth, admin, uploadMedia.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, statusCode: 400, message: 'Aucun fichier reçu' });

  const fileType = detectFileType(req.file.mimetype);

  if (isCloudinaryConfigured()) {
    const result = await uploadBufferToCloudinary(
      req.file.buffer,
      getCloudinaryFolder(),
      req.file.mimetype,
      ['jpg', 'png', 'webp', 'gif', 'mp4', 'webm', 'pdf']
    );
    return ok(
      res,
      { url: result.secure_url, publicId: result.public_id, fileType, mimetype: req.file.mimetype },
      'Fichier publicitaire téléversé sur Cloudinary'
    );
  }

  ok(
    res,
    { url: toUploadsUrl(req.file.filename), filename: req.file.filename, fileType, mimetype: req.file.mimetype },
    'Fichier publicitaire téléversé'
  );
}));

router.post('/multiple', auth, admin, upload.array('images', 10), asyncHandler(async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ success: false, statusCode: 400, message: 'Aucun fichier reçu' });

  if (isCloudinaryConfigured()) {
    const results = await Promise.all(req.files.map((f) => uploadBufferToCloudinary(f.buffer)));
    return ok(res, { urls: results.map((r) => r.secure_url) }, 'Images téléversées sur Cloudinary');
  }

  const urls = req.files.map((f) => toUploadsUrl(f.filename));
  ok(res, { urls }, 'Images téléversées');
}));

export default router;