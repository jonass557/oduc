import Order from '../models/Order.model.js';
import Product from '../models/Product.model.js';
import Service from '../models/Service.model.js';
import Ticket from '../models/Ticket.model.js';
import TicketOrder from '../models/TicketOrder.model.js';
import ConcertBanner from '../models/ConcertBanner.model.js';
import { getIkeepayConfig } from '../services/ikeepay.service.js';
import { getSebpayConfig } from '../services/sebpay.service.js';
import { buildTicketPayloadFromOrder, isTicketLikeName } from '../services/email.service.js';
import { resolveTicketPdfBuffer } from '../services/ticketPdf.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

const ORDER_STATUS_LABELS = {
  pending: 'En attente',
  confirmed: 'Confirmée',
  shipped: 'Expédiée',
  delivered: 'Livrée',
  cancelled: 'Annulée',
};

const generateOrderNumber = async () => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  for (let i = 0; i < 10; i += 1) {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const candidate = `OD-${date}-${suffix}`;
    const exists = await Order.findOne({ orderNumber: candidate });
    if (!exists) return candidate;
  }
  throw new ApiError(500, 'Impossible de générer un numéro de commande');
};

export const createOrder = asyncHandler(async (req, res) => {
  const { items, customer, shippingFee = 0, paymentMethod: rawMethod, mobileMoneyOperator = '', mtnPhone = '' } = req.body;
  let paymentMethod = rawMethod === 'online' ? 'ikeepay' : rawMethod;

  const [ikpCfg, sebCfg] = await Promise.all([getIkeepayConfig(), getSebpayConfig()]);
  const ikpActive = Boolean(ikpCfg.enabled && ikpCfg.publicKey);
  const sebActive = Boolean(sebCfg.enabled && sebCfg.configured);

  // Si une passerelle en ligne est active, toute tentative "mobile_money" bascule obligatoirement
  // sur la vraie passerelle (évite toute confirmation sans débit réel Mobile Money).
  if (paymentMethod === 'mobile_money') {
    if (sebActive) paymentMethod = 'sebpay';
    else if (ikpActive) paymentMethod = 'ikeepay';
  }

  if (paymentMethod === 'ikeepay' && !ikpActive) {
    throw new ApiError(400, 'Le paiement en ligne n’est pas encore configuré par l’administrateur');
  }

  if (paymentMethod === 'sebpay' && !sebActive) {
    throw new ApiError(400, 'Le paiement SEBPAY n’est pas encore configuré ou activé par l’administrateur');
  }

  const productIds = [...new Set(items.map((i) => i.product))];
  const products = await Product.find({ _id: { $in: productIds } }).select('name price image stock isActive');
  const productMap = new Map(products.map((p) => [String(p._id), p]));

  const normalizedItems = items.map((item) => {
    const product = productMap.get(item.product);
    if (!product) throw new ApiError(400, 'Un produit du panier est introuvable');
    if (!product.isActive) throw new ApiError(400, `Le produit "${product.name}" n'est plus disponible`);
    if (product.stock < item.quantity) {
      throw new ApiError(400, `Stock insuffisant pour "${product.name}" (disponible : ${product.stock})`);
    }
    return {
      product: product._id,
      name: product.name,
      price: product.price,
      quantity: item.quantity,
      image: product.image || '',
    };
  });

  const subtotal = normalizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const total = subtotal + shippingFee;

  const containsTicketProduct = normalizedItems.some((item) => isTicketLikeName(item.name));
  if (containsTicketProduct && paymentMethod === 'cash_on_delivery') {
    throw new ApiError(
      400,
      'Le paiement à la livraison n’est pas disponible pour les billets. Veuillez payer par Mobile Money.'
    );
  }

  const orderNumber = await generateOrderNumber();

  const order = await Order.create({
    orderNumber,
    user: req.user?._id || null,
    customer,
    items: normalizedItems,
    subtotal,
    shippingFee,
    total,
    paymentMethod,
    paymentStatus: paymentMethod === 'mobile_money' ? 'pending' : 'pending',
    mobileMoneyOperator:
      paymentMethod === 'mobile_money' || paymentMethod === 'sebpay' ? mobileMoneyOperator : '',
    mtnPhone: paymentMethod === 'mobile_money' || paymentMethod === 'sebpay' ? mtnPhone : '',
    status: 'pending',
  });

  await Promise.all(
    normalizedItems.map((item) =>
      Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } })
    )
  );

  created(res, { order }, 'Commande créée avec succès');
});

export const getOrders = asyncHandler(async (req, res) => {
  const { status, q } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (q) {
    filter.$or = [
      { orderNumber: { $regex: q, $options: 'i' } },
      { ikeepayRef: { $regex: q, $options: 'i' } },
      { sebpayTransactionId: { $regex: q, $options: 'i' } },
      { sebpaySessionId: { $regex: q, $options: 'i' } },
      { mtnPhone: { $regex: q, $options: 'i' } },
      { 'customer.fullName': { $regex: q, $options: 'i' } },
      { 'customer.email': { $regex: q, $options: 'i' } },
      { 'customer.phone': { $regex: q, $options: 'i' } },
    ];
  }
  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .populate('user', 'firstName lastName email phone role createdAt');
  ok(res, { orders });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({
    $or: [{ user: req.user._id }, { 'customer.email': req.user.email }],
  }).sort({ createdAt: -1 });
  ok(res, { orders });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'firstName lastName email');
  if (!order) throw new ApiError(404, 'Commande introuvable');
  if (req.user.role !== 'admin' && String(order.user?._id) !== String(req.user._id)) {
    throw new ApiError(403, 'Accès refusé à cette commande');
  }
  ok(res, { order });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, paymentStatus } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Commande introuvable');

  if (status) order.status = status;
  if (paymentStatus) order.paymentStatus = paymentStatus;
  await order.save();
  ok(res, { order }, 'Commande mise à jour');
});

export const deleteOrder = asyncHandler(async (req, res) => {
  const order = await Order.findByIdAndDelete(req.params.id);
  if (!order) throw new ApiError(404, 'Commande introuvable');
  ok(res, { id: order._id }, 'Commande supprimée');
});

export const deleteAllOrders = asyncHandler(async (_req, res) => {
  const result = await Order.deleteMany({});
  ok(res, { deletedCount: result.deletedCount || 0 }, 'Tous les ordres produits ont été supprimés');
});

export const downloadOrderTicketPdf = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Commande introuvable');

  const isOwner =
    String(order.user || '') === String(req.user._id) ||
    String(order.customer?.email || '').toLowerCase() === String(req.user.email || '').toLowerCase();
  if (req.user.role !== 'admin' && !isOwner) {
    throw new ApiError(403, 'Accès refusé à ce billet');
  }

  if (order.paymentStatus !== 'paid' && req.user.role !== 'admin') {
    throw new ApiError(400, 'Veuillez d’abord effectuer le paiement avant de télécharger le billet PDF');
  }

  const payload = await buildTicketPayloadFromOrder(order);
  const { buffer, filename } = await resolveTicketPdfBuffer(payload);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.length);
  res.send(buffer);
});

export const getStats = asyncHandler(async (req, res) => {
  const [
    totalOrders,
    totalProducts,
    totalServices,
    totalRevenue,
    recentOrders,
    statusCounts,
    totalTickets,
    publishedTickets,
    publishedBanners,
    totalTicketOrders,
    ticketAgg,
  ] = await Promise.all([
    Order.countDocuments(),
    Product.countDocuments(),
    Service.countDocuments(),
    Order.aggregate([{ $match: { status: { $ne: 'cancelled' } } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Order.find().sort({ createdAt: -1 }).limit(5).select('orderNumber customer.total total status createdAt'),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Ticket.countDocuments(),
    Ticket.countDocuments({ isPublished: true }),
    ConcertBanner.countDocuments({ isPublished: true }),
    TicketOrder.countDocuments(),
    TicketOrder.aggregate([
      { $match: { paymentStatus: 'paid' } },
      { $group: { _id: null, sold: { $sum: '$quantity' }, revenue: { $sum: '$total' } } },
    ]),
  ]);

  ok(res, {
    stats: {
      totalOrders,
      totalTicketOrders,
      totalProducts,
      totalServices,
      totalRevenue: totalRevenue[0]?.total || 0,
      recentOrders,
      statusCounts: Object.fromEntries(statusCounts.map((s) => [s._id, s.count])),
      totalTickets,
      publishedTickets,
      publishedBanners,
      ticketsSold: ticketAgg[0]?.sold || 0,
      ticketRevenue: ticketAgg[0]?.revenue || 0,
    },
  });
});

export { ORDER_STATUS_LABELS };