import { Router } from 'express';
import { register, login, logout, me, updateProfile, getUsers, updateUser } from '../controllers/auth.controller.js';
import { auth, admin } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import { registerSchema, loginSchema } from '../validations/schemas.js';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/logout', auth, logout);

router.get('/me', auth, me);
router.put('/me', auth, updateProfile);

router.get('/users', auth, admin, getUsers);
router.put('/users/:id', auth, admin, updateUser);

export default router;