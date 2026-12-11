import { Router } from 'express';
import {
  getAdminIkeepaySettings,
  updateAdminIkeepaySettings,
} from '../controllers/payment.controller.js';
import { auth, admin } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { ikeepaySettingsSchema } from '../validations/schemas.js';

const router = Router();

router.get('/ikeepay', auth, admin, getAdminIkeepaySettings);
router.put('/ikeepay', auth, admin, validate(ikeepaySettingsSchema), updateAdminIkeepaySettings);

export default router;
