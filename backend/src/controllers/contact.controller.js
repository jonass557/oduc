import ContactMessage from '../models/ContactMessage.model.js';
import { getSiteSettingsData } from './siteSettings.controller.js';
import { ApiError } from '../utils/ApiError.js';
import { ok, created } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createMessage = asyncHandler(async (req, res) => {
  const message = await ContactMessage.create(req.body);
  const site = await getSiteSettingsData();

  const text = [
    `Nouveau message de contact (Oduc)`,
    `Nom : ${message.name}`,
    `Email : ${message.email}`,
    message.phone ? `Téléphone : ${message.phone}` : null,
    `Sujet : ${message.subject}`,
    `Message : ${message.message}`,
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappUrl = site.whatsappNumber
    ? `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(text)}`
    : '';
  const mailtoUrl = site.contactEmail
    ? `mailto:${site.contactEmail}?subject=${encodeURIComponent(message.subject)}&body=${encodeURIComponent(text)}`
    : '';

  created(
    res,
    {
      message,
      delivery: {
        destination: site.contactDestination,
        whatsappNumber: site.whatsappNumber,
        contactEmail: site.contactEmail,
        whatsappUrl,
        mailtoUrl,
      },
    },
    'Message envoyé avec succès'
  );
});

export const getMessages = asyncHandler(async (req, res) => {
  const { status, q } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (q) {
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
      { subject: { $regex: q, $options: 'i' } },
    ];
  }
  const messages = await ContactMessage.find(filter).sort({ createdAt: -1 });
  ok(res, { messages });
});

export const getMessageById = asyncHandler(async (req, res) => {
  const message = await ContactMessage.findById(req.params.id);
  if (!message) throw new ApiError(404, 'Message introuvable');
  ok(res, { message });
});

export const updateMessageStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const message = await ContactMessage.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  );
  if (!message) throw new ApiError(404, 'Message introuvable');
  ok(res, { message }, 'Statut du message mis à jour');
});

export const deleteMessage = asyncHandler(async (req, res) => {
  const message = await ContactMessage.findByIdAndDelete(req.params.id);
  if (!message) throw new ApiError(404, 'Message introuvable');
  ok(res, { id: message._id }, 'Message supprimé');
});

export default { createMessage, getMessages, getMessageById, updateMessageStatus, deleteMessage };