import { Router } from 'express';
import {
  getProducts,
  getProductBySlug,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/product.controller.js';
import { auth, admin } from '../middlewares/auth.middleware.js';
import { validate, validateParams } from '../middlewares/validate.middleware.js';
import { productSchema, productUpdateSchema, paramsSchema } from '../validations/schemas.js';

const router = Router();

router.get('/', getProducts);
router.get('/slug/:slug', getProductBySlug);
router.get('/:id', validateParams(paramsSchema), getProductById);

router.post('/', auth, admin, validate(productSchema), createProduct);
router.put('/:id', auth, admin, validateParams(paramsSchema), validate(productUpdateSchema), updateProduct);
router.delete('/:id', auth, admin, validateParams(paramsSchema), deleteProduct);

export default router;