import { Router } from 'express';
import {
  getPublicPaymentsConfig,
  getPublicIkeepayConfig,
  verifyIkeepayPayment,
  createSebpaySession,
  verifySebpayPayment,
} from '../controllers/payment.controller.js';
import { auth, optionalAuth } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  ikeepayVerifySchema,
  sebpaySessionSchema,
  sebpayVerifySchema,
} from '../validations/schemas.js';

const router = Router();

router.get('/config', getPublicPaymentsConfig);
router.get('/ikeepay/config', getPublicIkeepayConfig);
router.post('/ikeepay/verify', optionalAuth, validate(ikeepayVerifySchema), verifyIkeepayPayment);
router.post('/inline/verify', optionalAuth, validate(ikeepayVerifySchema), verifyIkeepayPayment);

router.post('/sebpay/session', auth, validate(sebpaySessionSchema), createSebpaySession);
router.post('/sebpay/verify', optionalAuth, validate(sebpayVerifySchema), verifySebpayPayment);

export default router;
