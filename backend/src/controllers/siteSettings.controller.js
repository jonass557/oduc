import Setting from '../models/Setting.model.js';
import { ok } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

const normalizePhone = (value = '') => String(value || '').replace(/[^\d]/g, '');

export const getSiteSettingsData = async () => {
  const doc = await Setting.findOne({ key: 'global' }).lean();
  const s = doc?.site || {};
  const fallbackWhatsapp = normalizePhone(process.env.WHATSAPP_NUMBER || '225680404921');
  const whatsappNumber = normalizePhone(s.whatsappNumber) || fallbackWhatsapp;

  return {
    logoUrl: s.logoUrl || '',
    whatsappNumber,
    contactEmail: s.contactEmail || 'contact@oduc.com',
    address: s.address || 'Abidjan, Côte d’Ivoire',
    hours: s.hours || 'Lun – Sam : 8h – 18h',
    contactDestination: s.contactDestination || 'email',
  };
};

export const getPublicSiteSettings = asyncHandler(async (_req, res) => {
  const site = await getSiteSettingsData();
  ok(res, { site });
});

export const getAdminSiteSettings = asyncHandler(async (_req, res) => {
  const site = await getSiteSettingsData();
  ok(res, { site });
});

export const updateAdminSiteSettings = asyncHandler(async (req, res) => {
  const { logoUrl, whatsappNumber, contactEmail, address, hours, contactDestination } = req.body;

  let doc = await Setting.findOne({ key: 'global' });
  if (!doc) {
    doc = new Setting({ key: 'global', site: {}, ikeepay: {} });
  }
  if (!doc.site) doc.site = {};

  if (typeof logoUrl === 'string') doc.site.logoUrl = logoUrl.trim();
  if (typeof whatsappNumber === 'string') doc.site.whatsappNumber = normalizePhone(whatsappNumber);
  if (typeof contactEmail === 'string' && contactEmail.trim()) {
    doc.site.contactEmail = contactEmail.trim().toLowerCase();
  }
  if (typeof address === 'string') doc.site.address = address.trim();
  if (typeof hours === 'string') doc.site.hours = hours.trim();
  if (contactDestination) doc.site.contactDestination = contactDestination;

  await doc.save();
  const site = await getSiteSettingsData();
  ok(res, { site }, 'Paramètres du site enregistrés');
});
