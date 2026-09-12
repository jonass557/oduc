import { Router } from 'express';
import {
  createMessage,
  getMessages,
  getMessageById,
  updateMessageStatus,
  deleteMessage,
} from '../controllers/contact.controller.js';
import { auth, admin } from '../middlewares/auth.middleware.js';
import { validate, validateParams } from '../middlewares/validate.middleware.js';
import { contactMessageSchema, contactMessageStatusSchema, paramsSchema } from '../validations/schemas.js';

const router = Router();

router.post('/', validate(contactMessageSchema), createMessage);

router.get('/', auth, admin, getMessages);
router.get('/:id', auth, admin, validateParams(paramsSchema), getMessageById);
router.put('/:id/status', auth, admin, validateParams(paramsSchema), validate(contactMessageStatusSchema), updateMessageStatus);
router.delete('/:id', auth, admin, validateParams(paramsSchema), deleteMessage);

export default router;