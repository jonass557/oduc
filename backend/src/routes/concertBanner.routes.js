import { Router } from 'express';
import {
  getConcertBanners,
  getConcertBannerById,
  createConcertBanner,
  updateConcertBanner,
  togglePublishConcertBanner,
  deleteConcertBanner,
} from '../controllers/concertBanner.controller.js';
import { auth, admin, optionalAuth } from '../middlewares/auth.middleware.js';
import { validate, validateParams } from '../middlewares/validate.middleware.js';
import {
  concertBannerSchema,
  concertBannerUpdateSchema,
  publishToggleSchema,
  paramsSchema,
} from '../validations/schemas.js';

const router = Router();

router.get('/', optionalAuth, getConcertBanners);
router.get('/:id', auth, admin, validateParams(paramsSchema), getConcertBannerById);
router.post('/', auth, admin, validate(concertBannerSchema), createConcertBanner);
router.put(
  '/:id',
  auth,
  admin,
  validateParams(paramsSchema),
  validate(concertBannerUpdateSchema),
  updateConcertBanner
);
router.patch(
  '/:id/publish',
  auth,
  admin,
  validateParams(paramsSchema),
  validate(publishToggleSchema),
  togglePublishConcertBanner
);
router.delete('/:id', auth, admin, validateParams(paramsSchema), deleteConcertBanner);

export default router;
