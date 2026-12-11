import { Router } from 'express';
import {
  createOrder,
  getOrders,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  deleteOrder,
  getStats,
} from '../controllers/order.controller.js';
import { auth, admin, optionalAuth } from '../middlewares/auth.middleware.js';
import { validate, validateParams } from '../middlewares/validate.middleware.js';
import { orderSchema, orderStatusSchema, paramsSchema } from '../validations/schemas.js';

const router = Router();

router.post('/', optionalAuth, validate(orderSchema), createOrder);
router.get('/stats', auth, admin, getStats);
router.get('/mine', auth, getMyOrders);

router.get('/', auth, admin, getOrders);
router.get('/:id', auth, validateParams(paramsSchema), getOrderById);
router.put('/:id/status', auth, admin, validateParams(paramsSchema), validate(orderStatusSchema), updateOrderStatus);
router.delete('/:id', auth, admin, validateParams(paramsSchema), deleteOrder);

export default router;