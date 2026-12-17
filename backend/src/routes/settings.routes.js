import { Router } from 'express';
import {
  getAdminIkeepaySettings,
  updateAdminIkeepaySettings,
  getAdminSebpaySettings,
  updateAdminSebpaySettings,
} from '../controllers/payment.controller.js';
import {
  getPublicSiteSettings,
  getAdminSiteSettings,
  updateAdminSiteSettings,
} from '../controllers/siteSettings.controller.js';
import { auth, admin } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  ikeepaySettingsSchema,
  sebpaySettingsSchema,
  siteSettingsSchema,
} from '../validations/schemas.js';

const router = Router();

router.get('/public', getPublicSiteSettings);
router.get('/site', auth, admin, getAdminSiteSettings);
router.put('/site', auth, admin, validate(siteSettingsSchema), updateAdminSiteSettings);

router.get('/ikeepay', auth, admin, getAdminIkeepaySettings);
router.put('/ikeepay', auth, admin, validate(ikeepaySettingsSchema), updateAdminIkeepaySettings);

router.get('/sebpay', auth, admin, getAdminSebpaySettings);
router.put('/sebpay', auth, admin, validate(sebpaySettingsSchema), updateAdminSebpaySettings);

export default router;
