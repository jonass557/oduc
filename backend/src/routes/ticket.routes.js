import { Router } from 'express';
import {
  getTickets,
  getTicketById,
  createTicket,
  updateTicket,
  togglePublishTicket,
  deleteTicket,
  purchaseTicket,
  getMyTicketOrders,
  getAllTicketOrders,
  updateTicketOrderStatus,
  deleteTicketOrder,
} from '../controllers/ticket.controller.js';
import { auth, admin, optionalAuth } from '../middlewares/auth.middleware.js';
import { validate, validateParams } from '../middlewares/validate.middleware.js';
import {
  ticketSchema,
  ticketUpdateSchema,
  publishToggleSchema,
  ticketPurchaseSchema,
  ticketOrderStatusSchema,
  paramsSchema,
} from '../validations/schemas.js';

const router = Router();

router.get('/orders/mine', auth, getMyTicketOrders);
router.get('/orders/all', auth, admin, getAllTicketOrders);
router.put(
  '/orders/:id/status',
  auth,
  admin,
  validateParams(paramsSchema),
  validate(ticketOrderStatusSchema),
  updateTicketOrderStatus
);
router.delete('/orders/:id', auth, admin, validateParams(paramsSchema), deleteTicketOrder);

router.get('/', optionalAuth, getTickets);
router.get('/:id', optionalAuth, validateParams(paramsSchema), getTicketById);
router.post('/', auth, admin, validate(ticketSchema), createTicket);
router.put(
  '/:id',
  auth,
  admin,
  validateParams(paramsSchema),
  validate(ticketUpdateSchema),
  updateTicket
);
router.patch(
  '/:id/publish',
  auth,
  admin,
  validateParams(paramsSchema),
  validate(publishToggleSchema),
  togglePublishTicket
);
router.delete('/:id', auth, admin, validateParams(paramsSchema), deleteTicket);
router.post(
  '/:id/purchase',
  optionalAuth,
  validateParams(paramsSchema),
  validate(ticketPurchaseSchema),
  purchaseTicket
);

export default router;
