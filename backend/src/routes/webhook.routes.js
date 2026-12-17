import { Router } from 'express';
import { handleIkeepayWebhook, handleSebpayWebhook } from '../controllers/payment.controller.js';

const router = Router();

router.post('/ikeepay', handleIkeepayWebhook);
router.post('/sebpay', handleSebpayWebhook);

export default router;
