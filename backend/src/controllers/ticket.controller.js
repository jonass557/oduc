import mongoose from 'mongoose';
import Ticket from '../models/Ticket.model.js';
import TicketOrder from '../models/TicketOrder.model.js';
import { getIkeepayConfig } from '../services/ikeepay.service.js';
import { getSebpayConfig } from '../services/sebpay.service.js';
import { sendTicketPurchaseEmail } from '../services/email.service.js';
import { resolveTicketPdfBuffer } from '../services/ticketPdf.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

const generateTicketCode = async () => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  for (let i = 0; i < 10; i += 1) {
    const suffix = Math.floor(1000 + Math.random() * 9000);
    const candidate = `TCK-${date}-${suffix}`;
    const exists = await TicketOrder.findOne({ ticketCode: candidate });
    if (!exists) return candidate;
  }
  throw new ApiError(500, 'Impossible de générer un code de ticket');
};

export const getTickets = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const { published, q } = req.query;

  const filter = {};
  if (!isAdmin) {
    filter.isPublished = true;
  } else if (published === 'true') {
    filter.isPublished = true;
  } else if (published === 'false') {
    filter.isPublished = false;
  }

  if (q) {
    filter.$or = [
      { title: { $regex: q, $options: 'i' } },
      { concertTitle: { $regex: q, $options: 'i' } },
      { tier: { $regex: q, $options: 'i' } },
      { venue: { $regex: q, $options: 'i' } },
    ];
  }

  const tickets = await Ticket.find(filter).sort({ createdAt: -1 });
  ok(res, { tickets });
});

export const getTicketById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const ticket = mongoose.Types.ObjectId.isValid(id)
    ? await Ticket.findById(id)
    : await Ticket.findOne({ slug: id.toLowerCase() });
  if (!ticket) throw new ApiError(404, 'Ticket introuvable');
  if (!ticket.isPublished && req.user?.role !== 'admin') {
    throw new ApiError(404, 'Ticket introuvable');
  }
  ok(res, { ticket });
});

export const createTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.create(req.body);
  created(res, { ticket }, 'Ticket créé avec succès');
});

export const updateTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!ticket) throw new ApiError(404, 'Ticket introuvable');
  ok(res, { ticket }, 'Ticket mis à jour');
});

export const togglePublishTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findById(req.params.id);
  if (!ticket) throw new ApiError(404, 'Ticket introuvable');

  ticket.isPublished =
    typeof req.body?.isPublished === 'boolean' ? req.body.isPublished : !ticket.isPublished;
  await ticket.save();
  ok(res, { ticket }, ticket.isPublished ? 'Ticket publié sur l’accueil' : 'Ticket retiré de l’accueil');
});

export const deleteTicket = asyncHandler(async (req, res) => {
  const ticket = await Ticket.findByIdAndDelete(req.params.id);
  if (!ticket) throw new ApiError(404, 'Ticket introuvable');
  ok(res, { id: ticket._id }, 'Ticket supprimé');
});

export const purchaseTicket = asyncHandler(async (req, res) => {
  const {
    quantity,
    paymentMethod: rawMethod = 'mobile_money',
    mobileMoneyOperator = 'mtn',
    mobileMoneyPhone = '',
    buyer,
  } = req.body;
  let paymentMethod = rawMethod === 'online' ? 'ikeepay' : rawMethod;

  const [ikpCfg, sebCfg] = await Promise.all([getIkeepayConfig(), getSebpayConfig()]);
  const ikpActive = Boolean(ikpCfg.enabled && ikpCfg.publicKey);
  const sebActive = Boolean(sebCfg.enabled && sebCfg.configured);

  // Si une passerelle en ligne est active, imposer le passage par la passerelle réelle
  // afin qu'aucun billet ne soit validé "paid" sans débit Mobile Money effectif.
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

  const ticket = await Ticket.findOneAndUpdate(
    {
      _id: req.params.id,
      isPublished: true,
      quantity: { $gte: quantity },
    },
    {
      $inc: { quantity: -quantity, soldCount: quantity },
    },
    { new: true }
  );

  if (!ticket) {
    const existing = await Ticket.findById(req.params.id);
    if (!existing || !existing.isPublished) {
      throw new ApiError(404, 'Ce ticket n’est pas disponible à la vente');
    }
    throw new ApiError(
      400,
      `Places insuffisantes pour "${existing.title}" (disponibles : ${existing.quantity})`
    );
  }

  const ticketCode = await generateTicketCode();
  const unitPrice = ticket.price;
  const total = unitPrice * quantity;
  const isGateway = paymentMethod === 'ikeepay' || paymentMethod === 'sebpay';
  const paymentReference = isGateway
    ? ''
    : `MM-${mobileMoneyOperator.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;

  const ticketOrder = await TicketOrder.create({
    ticketCode,
    ticket: ticket._id,
    ticketSnapshot: {
      title: ticket.title,
      tier: ticket.tier,
      concertTitle: ticket.concertTitle,
      eventDate: ticket.eventDate,
      venue: ticket.venue,
      price: ticket.price,
      image: ticket.image || '',
      pdfUrl: ticket.pdfUrl || '',
      pdfName: ticket.pdfName || '',
    },
    user: req.user?._id || null,
    buyer,
    quantity,
    unitPrice,
    total,
    paymentMethod,
    mobileMoneyOperator:
      isGateway
        ? mobileMoneyOperator && ['mtn', 'orange', 'moov', 'wave'].includes(mobileMoneyOperator)
          ? mobileMoneyOperator
          : paymentMethod
        : mobileMoneyOperator,
    mobileMoneyPhone: mobileMoneyPhone || buyer.phone,
    paymentReference,
    // Jamais marquer "paid" sans validation de la passerelle réelle (ou confirmation admin)
    paymentStatus: isGateway ? 'pending' : 'pending',
  });

  created(
    res,
    { ticketOrder, remainingQuantity: ticket.quantity, requiresPayment: true },
    paymentMethod === 'sebpay'
      ? 'Réservation créée — redirection vers le paiement sécurisé'
      : 'Réservation créée — effectuez le paiement pour obtenir votre billet PDF'
  );
});

export const getMyTicketOrders = asyncHandler(async (req, res) => {
  const ticketOrders = await TicketOrder.find({
    $or: [{ user: req.user._id }, { 'buyer.email': req.user.email }],
  })
    .populate('ticket', 'title tier concertTitle eventDate venue image pdfUrl pdfName')
    .sort({ createdAt: -1 });
  ok(res, { ticketOrders });
});

export const getAllTicketOrders = asyncHandler(async (req, res) => {
  const { status, q } = req.query;
  const filter = {};
  if (status) filter.paymentStatus = status;
  if (q) {
    filter.$or = [
      { ticketCode: { $regex: q, $options: 'i' } },
      { paymentReference: { $regex: q, $options: 'i' } },
      { ikeepayRef: { $regex: q, $options: 'i' } },
      { sebpayTransactionId: { $regex: q, $options: 'i' } },
      { sebpaySessionId: { $regex: q, $options: 'i' } },
      { 'buyer.fullName': { $regex: q, $options: 'i' } },
      { 'buyer.email': { $regex: q, $options: 'i' } },
      { 'buyer.phone': { $regex: q, $options: 'i' } },
      { mobileMoneyPhone: { $regex: q, $options: 'i' } },
      { 'ticketSnapshot.title': { $regex: q, $options: 'i' } },
    ];
  }

  const ticketOrders = await TicketOrder.find(filter)
    .populate('ticket', 'title tier concertTitle eventDate venue image pdfUrl pdfName')
    .populate('user', 'firstName lastName email phone role createdAt')
    .sort({ createdAt: -1 });

  ok(res, { ticketOrders });
});

export const updateTicketOrderStatus = asyncHandler(async (req, res) => {
  const { paymentStatus } = req.body;
  const ticketOrder = await TicketOrder.findByIdAndUpdate(
    req.params.id,
    { paymentStatus },
    { new: true, runValidators: true }
  )
    .populate('ticket', 'title tier concertTitle eventDate venue image pdfUrl pdfName')
    .populate('user', 'firstName lastName email phone role createdAt');
  if (!ticketOrder) throw new ApiError(404, 'Achat de ticket introuvable');
  if (paymentStatus === 'paid' && !ticketOrder.emailSent) {
    await sendTicketPurchaseEmail(ticketOrder);
  }
  ok(res, { ticketOrder }, 'Statut du ticket mis à jour');
});

export const downloadTicketOrderPdf = asyncHandler(async (req, res) => {
  const ticketOrder = await TicketOrder.findById(req.params.id).populate('ticket', 'pdfUrl pdfName');
  if (!ticketOrder) throw new ApiError(404, 'Billet introuvable');

  const isOwner =
    String(ticketOrder.user || '') === String(req.user._id) ||
    String(ticketOrder.buyer?.email || '').toLowerCase() === String(req.user.email || '').toLowerCase();
  if (req.user.role !== 'admin' && !isOwner) {
    throw new ApiError(403, 'Accès refusé à ce billet');
  }

  if (ticketOrder.paymentStatus !== 'paid' && req.user.role !== 'admin') {
    throw new ApiError(400, 'Le téléchargement du billet PDF est disponible une fois le paiement confirmé');
  }

  const { buffer, filename } = await resolveTicketPdfBuffer(ticketOrder);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', buffer.length);
  res.send(buffer);
});

export const deleteTicketOrder = asyncHandler(async (req, res) => {
  const ticketOrder = await TicketOrder.findByIdAndDelete(req.params.id);
  if (!ticketOrder) throw new ApiError(404, 'Achat de ticket introuvable');
  ok(res, { id: ticketOrder._id }, 'Ordre de billet supprimé');
});

export const deleteAllTicketOrders = asyncHandler(async (_req, res) => {
  const result = await TicketOrder.deleteMany({});
  ok(res, { deletedCount: result.deletedCount || 0 }, 'Tous les ordres billets ont été supprimés');
});

export default {
  getTickets,
  getTicketById,
  createTicket,
  updateTicket,
  togglePublishTicket,
  deleteTicket,
  purchaseTicket,
  getMyTicketOrders,
  getAllTicketOrders,
  updateTicketOrderStatus,
  downloadTicketOrderPdf,
  deleteTicketOrder,
  deleteAllTicketOrders,
};
