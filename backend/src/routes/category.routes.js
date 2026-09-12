import { Router } from 'express';
import {
  getCategories,
  getCategoryBySlug,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/category.controller.js';
import { auth, admin } from '../middlewares/auth.middleware.js';
import { validate, validateParams } from '../middlewares/validate.middleware.js';
import { categorySchema, categoryUpdateSchema, paramsSchema } from '../validations/schemas.js';

const router = Router();

router.get('/', getCategories);
router.get('/slug/:slug', getCategoryBySlug);
router.get('/:id', validateParams(paramsSchema), getCategoryById);

router.post('/', auth, admin, validate(categorySchema), createCategory);
router.put('/:id', auth, admin, validateParams(paramsSchema), validate(categoryUpdateSchema), updateCategory);
router.delete('/:id', auth, admin, validateParams(paramsSchema), deleteCategory);

export default router;