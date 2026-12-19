import { Router } from 'express';
import {
  getAdminIkeepaySettings,
  updateAdminIkeepaySettings,
  getAdminSebpaySettings,
  updateAdminSebpaySettings,
  getAdminSmtpSettings,
  updateAdminSmtpSettings,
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
  smtpSettingsSchema,
  siteSettingsSchema,
} from '../validations/schemas.js';

const router = Router();

router.get('/public', getPublicSiteSettings);
router.get('/site', auth, admin, getAdminSiteSettings);
router.put('/site', auth, admin, validate(siteSettingsSchema), updateAdminSiteSettings);

router.get('/ikeepay', auth, admin, getAdminIkeepaySettings);
router.put('/ikeepay', auth, admin, validate(ikeepaySettingsSchema), updateAdminIkeepaySettings);
router.get('/inline-gateway', auth, admin, getAdminIkeepaySettings);
router.put('/inline-gateway', auth, admin, validate(ikeepaySettingsSchema), updateAdminIkeepaySettings);

router.get('/sebpay', auth, admin, getAdminSebpaySettings);
router.put('/sebpay', auth, admin, validate(sebpaySettingsSchema), updateAdminSebpaySettings);

router.get('/smtp', auth, admin, getAdminSmtpSettings);
router.put('/smtp', auth, admin, validate(smtpSettingsSchema), updateAdminSmtpSettings);

export default router;
