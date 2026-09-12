import { Router } from 'express';
import {
  getServices,
  getServiceBySlug,
  getServiceById,
  createService,
  updateService,
  deleteService,
} from '../controllers/service.controller.js';
import { auth, admin } from '../middlewares/auth.middleware.js';
import { validate, validateParams } from '../middlewares/validate.middleware.js';
import { serviceSchema, serviceUpdateSchema, paramsSchema } from '../validations/schemas.js';

const router = Router();

router.get('/', getServices);
router.get('/slug/:slug', getServiceBySlug);
router.get('/:id', validateParams(paramsSchema), getServiceById);

router.post('/', auth, admin, validate(serviceSchema), createService);
router.put('/:id', auth, admin, validateParams(paramsSchema), validate(serviceUpdateSchema), updateService);
router.delete('/:id', auth, admin, validateParams(paramsSchema), deleteService);

export default router;