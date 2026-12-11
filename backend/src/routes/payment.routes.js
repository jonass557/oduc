import { Router } from 'express';
import {
  getPublicIkeepayConfig,
  verifyIkeepayPayment,
} from '../controllers/payment.controller.js';
import { optionalAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { ikeepayVerifySchema } from '../validations/schemas.js';

const router = Router();

router.get('/ikeepay/config', getPublicIkeepayConfig);
router.post('/ikeepay/verify', optionalAuth, validate(ikeepayVerifySchema), verifyIkeepayPayment);

export default router;
