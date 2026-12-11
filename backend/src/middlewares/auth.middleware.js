import jwt from 'jsonwebtoken';
import User from '../models/User.model.js';

export const signToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || 'change_me_with_a_long_secret_key_at_least_32_chars',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

export const auth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ success: false, statusCode: 401, message: 'Authentification requise' });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'change_me_with_a_long_secret_key_at_least_32_chars');
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, statusCode: 401, message: 'Compte introuvable ou désactivé' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, statusCode: 401, message: 'Session expirée, veuillez vous reconnecter' });
  }
};

export const optionalAuth = async (req, _res, next) => {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return next();
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'change_me_with_a_long_secret_key_at_least_32_chars');
    const user = await User.findById(decoded.id);
    if (user && user.isActive) req.user = user;
  } catch {
    // Jeton invalide ou expiré ignoré pour les routes optionnelles
  }
  next();
};

export const admin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ success: false, statusCode: 403, message: 'Accès réservé aux administrateurs' });
  }
  next();
};

export default auth;