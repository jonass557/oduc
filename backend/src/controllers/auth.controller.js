import User from '../models/User.model.js';
import { signToken } from '../middlewares/auth.middleware.js';
import { ok, created } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const register = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const existing = await User.findOne({ email });
  if (existing) throw new ApiError(409, 'Un compte existe déjà avec cet email');

  const user = await User.create(req.body);
  const token = signToken(user);
  created(res, { user: user.toSafeJSON(), token }, 'Inscription réussie');
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Email ou mot de passe incorrect');
  }
  if (!user.isActive) throw new ApiError(403, 'Ce compte est désactivé');

  const token = signToken(user);
  ok(res, { user: user.toSafeJSON(), token }, 'Connexion réussie');
});

export const logout = asyncHandler(async (req, res) => {
  ok(res, null, 'Déconnexion réussie');
});

export const me = asyncHandler(async (req, res) => {
  ok(res, { user: req.user.toSafeJSON() }, 'Profil récupéré');
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { firstName, lastName, phone, avatar, password, currentPassword } = req.body;
  const user = req.user;

  if (firstName !== undefined) user.firstName = firstName;
  if (lastName !== undefined) user.lastName = lastName;
  if (phone !== undefined) user.phone = phone;
  if (avatar !== undefined) user.avatar = avatar;

  if (password) {
    if (!currentPassword || !(await user.comparePassword(currentPassword))) {
      throw new ApiError(400, 'Mot de passe actuel incorrect');
    }
    user.password = password;
  }

  await user.save();
  ok(res, { user: user.toSafeJSON() }, 'Profil mis à jour');
});

export const getUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  ok(res, { users: users.map((u) => u.toSafeJSON()) });
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'Utilisateur introuvable');

  const { firstName, lastName, phone, avatar, role, isActive } = req.body;
  if (firstName !== undefined) user.firstName = firstName;
  if (lastName !== undefined) user.lastName = lastName;
  if (phone !== undefined) user.phone = phone;
  if (avatar !== undefined) user.avatar = avatar;
  if (role !== undefined) user.role = role;
  if (isActive !== undefined) user.isActive = isActive;

  await user.save();
  ok(res, { user: user.toSafeJSON() }, 'Utilisateur mis à jour');
});

export default { register, login, logout, me, updateProfile, getUsers, updateUser };