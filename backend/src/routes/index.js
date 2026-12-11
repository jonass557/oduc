import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import serviceRoutes from './service.routes.js';
import categoryRoutes from './category.routes.js';
import productRoutes from './product.routes.js';
import orderRoutes from './order.routes.js';
import uploadRoutes from './upload.routes.js';
import contactRoutes from './contact.routes.js';
import ticketRoutes from './ticket.routes.js';
import concertBannerRoutes from './concertBanner.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/services', serviceRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);
router.use('/upload', uploadRoutes);
router.use('/contact', contactRoutes);
router.use('/tickets', ticketRoutes);
router.use('/concert-banners', concertBannerRoutes);

export default router;