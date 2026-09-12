import Service from '../models/Service.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getServices = asyncHandler(async (req, res) => {
  const { q, active } = req.query;
  const filter = {};
  if (active === 'true') filter.isActive = true;
  if (active === 'false') filter.isActive = false;
  if (q) {
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
      { shortDescription: { $regex: q, $options: 'i' } },
    ];
  }
  const services = await Service.find(filter).sort({ order: 1, createdAt: -1 });
  ok(res, { services });
});

export const getServiceBySlug = asyncHandler(async (req, res) => {
  const service = await Service.findOne({ slug: req.params.slug });
  if (!service) throw new ApiError(404, 'Service introuvable');
  ok(res, { service });
});

export const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new ApiError(404, 'Service introuvable');
  ok(res, { service });
});

export const createService = asyncHandler(async (req, res) => {
  const service = await Service.create(req.body);
  created(res, { service }, 'Service créé');
});

export const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!service) throw new ApiError(404, 'Service introuvable');
  ok(res, { service }, 'Service mis à jour');
});

export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findByIdAndDelete(req.params.id);
  if (!service) throw new ApiError(404, 'Service introuvable');
  ok(res, { id: service._id }, 'Service supprimé');
});

export default { getServices, getServiceBySlug, getServiceById, createService, updateService, deleteService };