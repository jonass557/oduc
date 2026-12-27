import { Router } from 'express';
import healthRoutes from './health.routes.js';
import homeRoutes from './home.routes.js';
import authRoutes from './auth.routes.js';
import serviceRoutes from './service.routes.js';
import categoryRoutes from './category.routes.js';
import productRoutes from './product.routes.js';
import orderRoutes from './order.routes.js';
import uploadRoutes from './upload.routes.js';
import contactRoutes from './contact.routes.js';
import ticketRoutes from './ticket.routes.js';
import concertBannerRoutes from './concertBanner.routes.js';
import paymentRoutes from './payment.routes.js';
import settingsRoutes from './settings.routes.js';
import webhookRoutes from './webhook.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/home', homeRoutes);
router.use('/auth', authRoutes);
router.use('/services', serviceRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/orders', orderRoutes);
router.use('/upload', uploadRoutes);
router.use('/contact', contactRoutes);
router.use('/tickets', ticketRoutes);
router.use('/concert-banners', concertBannerRoutes);
router.use('/payments', paymentRoutes);
router.use('/settings', settingsRoutes);
router.use('/webhooks', webhookRoutes);

export default router;