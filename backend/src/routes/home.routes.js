import { Router } from 'express';
import { getHomeBootstrap } from '../controllers/home.controller.js';

const router = Router();

router.get('/', getHomeBootstrap);

export default router;
