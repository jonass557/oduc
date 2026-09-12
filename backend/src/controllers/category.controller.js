import Category from '../models/Category.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getCategories = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.active === 'true') filter.isActive = true;
  const categories = await Category.find(filter).sort({ name: 1 });
  ok(res, { categories });
});

export const getCategoryBySlug = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug });
  if (!category) throw new ApiError(404, 'Catégorie introuvable');
  ok(res, { category });
});

export const getCategoryById = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Catégorie introuvable');
  ok(res, { category });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create(req.body);
  created(res, { category }, 'Catégorie créée');
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!category) throw new ApiError(404, 'Catégorie introuvable');
  ok(res, { category }, 'Catégorie mise à jour');
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) throw new ApiError(404, 'Catégorie introuvable');
  ok(res, { id: category._id }, 'Catégorie supprimée');
});

export default { getCategories, getCategoryBySlug, getCategoryById, createCategory, updateCategory, deleteCategory };