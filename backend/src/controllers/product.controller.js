import Product from '../models/Product.model.js';
import Category from '../models/Category.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

const PUBLIC_FILTER = { isActive: true };

export const getProducts = asyncHandler(async (req, res) => {
  const { q, category, featured, min, max, active } = req.query;
  const filter = {};

  if (active !== 'false') {
    const isAdmin = req.user && req.user.role === 'admin';
    if (!isAdmin) Object.assign(filter, PUBLIC_FILTER);
    else if (active === 'true') filter.isActive = true;
    else if (active === 'false') filter.isActive = false;
  } else if (!(req.user && req.user.role === 'admin')) {
    Object.assign(filter, PUBLIC_FILTER);
  }

  if (featured === 'true') filter.featured = true;

  if (category) {
    const cat = await Category.findOne({ slug: category });
    if (!cat) throw new ApiError(404, 'Catégorie introuvable');
    filter.category = cat._id;
  }

  if (q) {
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
      { shortDescription: { $regex: q, $options: 'i' } },
    ];
  }

  if (min !== undefined || max !== undefined) {
    filter.price = {};
    if (min !== undefined) filter.price.$gte = Number(min);
    if (max !== undefined) filter.price.$lte = Number(max);
  }

  const products = await Product.find(filter)
    .populate('category', 'name slug')
    .sort({ createdAt: -1 });

  ok(res, { products });
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug }).populate('category', 'name slug');
  if (!product) throw new ApiError(404, 'Produit introuvable');
  ok(res, { product });
});

export const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate('category', 'name slug');
  if (!product) throw new ApiError(404, 'Produit introuvable');
  ok(res, { product });
});

export const createProduct = asyncHandler(async (req, res) => {
  const product = await Product.create(req.body);
  ok(res, { product }, 'Produit créé', 201);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  }).populate('category', 'name slug');
  if (!product) throw new ApiError(404, 'Produit introuvable');
  ok(res, { product }, 'Produit mis à jour');
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Produit introuvable');
  ok(res, { id: product._id }, 'Produit supprimé');
});

export default { getProducts, getProductBySlug, getProductById, createProduct, updateProduct, deleteProduct };