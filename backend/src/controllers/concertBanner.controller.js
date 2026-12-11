import ConcertBanner from '../models/ConcertBanner.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getConcertBanners = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const { published, placement } = req.query;

  const filter = {};
  if (!isAdmin) {
    filter.isPublished = true;
  } else if (published === 'true') {
    filter.isPublished = true;
  } else if (published === 'false') {
    filter.isPublished = false;
  }

  if (placement === 'home') {
    filter.placement = 'home';
  } else if (placement === 'tickets') {
    filter.$or = [{ placement: 'tickets' }, { placement: { $exists: false } }];
  }

  const banners = await ConcertBanner.find(filter).sort({ order: 1, createdAt: -1 });
  ok(res, { banners });
});

export const getConcertBannerById = asyncHandler(async (req, res) => {
  const banner = await ConcertBanner.findById(req.params.id);
  if (!banner) throw new ApiError(404, 'Bannière introuvable');
  ok(res, { banner });
});

export const createConcertBanner = asyncHandler(async (req, res) => {
  const banner = await ConcertBanner.create(req.body);
  created(res, { banner }, 'Bannière créée avec succès');
});

export const updateConcertBanner = asyncHandler(async (req, res) => {
  const banner = await ConcertBanner.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!banner) throw new ApiError(404, 'Bannière introuvable');
  ok(res, { banner }, 'Bannière mise à jour');
});

export const togglePublishConcertBanner = asyncHandler(async (req, res) => {
  const banner = await ConcertBanner.findById(req.params.id);
  if (!banner) throw new ApiError(404, 'Bannière introuvable');

  banner.isPublished =
    typeof req.body?.isPublished === 'boolean' ? req.body.isPublished : !banner.isPublished;
  await banner.save();
  ok(res, { banner }, banner.isPublished ? 'Bannière publiée sur l’accueil' : 'Bannière masquée');
});

export const deleteConcertBanner = asyncHandler(async (req, res) => {
  const banner = await ConcertBanner.findByIdAndDelete(req.params.id);
  if (!banner) throw new ApiError(404, 'Bannière introuvable');
  ok(res, { id: banner._id }, 'Bannière supprimée');
});

export default {
  getConcertBanners,
  getConcertBannerById,
  createConcertBanner,
  updateConcertBanner,
  togglePublishConcertBanner,
  deleteConcertBanner,
};
