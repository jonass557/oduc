import { Router } from 'express';
import { handleIkeepayWebhook } from '../controllers/payment.controller.js';

const router = Router();

router.post('/ikeepay', handleIkeepayWebhook);

export default router;
