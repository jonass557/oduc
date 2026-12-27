import Service from '../models/Service.model.js';
import Product from '../models/Product.model.js';
import Category from '../models/Category.model.js';
import ConcertBanner from '../models/ConcertBanner.model.js';
import Ticket from '../models/Ticket.model.js';
import { ok } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Regroupe les données publiques de la page d'accueil en un seul appel HTTP
 * afin d'accélérer le chargement sur connexions mobiles lentes ou instables.
 */
export const getHomeBootstrap = asyncHandler(async (_req, res) => {
  const [services, products, categoriesCount, homeBanners, ticketBanners, tickets] =
    await Promise.all([
      Service.find({ isActive: true }).sort({ order: 1, createdAt: -1 }).lean(),
      Product.find({ isActive: true, featured: true })
        .populate('category', 'name slug')
        .sort({ createdAt: -1 })
        .lean(),
      Category.countDocuments({ isActive: true }),
      ConcertBanner.find({ isPublished: true, placement: 'home' })
        .sort({ order: 1, createdAt: -1 })
        .lean(),
      ConcertBanner.find({
        isPublished: true,
        $or: [{ placement: 'tickets' }, { placement: { $exists: false } }],
      })
        .sort({ order: 1, createdAt: -1 })
        .lean(),
      Ticket.find({ isPublished: true }).sort({ createdAt: -1 }).lean(),
    ]);

  ok(res, {
    services,
    products,
    categoriesCount,
    homeBanners,
    ticketBanners,
    tickets,
  });
});

export default { getHomeBootstrap };
