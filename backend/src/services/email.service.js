import nodemailer from 'nodemailer';
import Setting from '../models/Setting.model.js';
import Product from '../models/Product.model.js';
import Ticket from '../models/Ticket.model.js';
import { resolveTicketPdfBuffer } from './ticketPdf.service.js';

export const isTicketLikeName = (name = '') =>
  /\b(tickets?|billets?|billetterie|pass\s+(concert|vip|vvip|standard|early))\b/i.test(String(name || ''));

export const getSmtpConfig = async () => {
  const doc = await Setting.findOne({ key: 'global' }).lean();
  const dbSmtp = doc?.smtp || {};
  const siteEmail = doc?.site?.contactEmail || '';

  const host = (dbSmtp.host || process.env.SMTP_HOST || '').trim();
  const port = Number(dbSmtp.port || process.env.SMTP_PORT || 587) || 587;
  const secure =
    typeof dbSmtp.secure === 'boolean' && dbSmtp.host
      ? dbSmtp.secure
      : process.env.SMTP_SECURE === 'true' || port === 465;
  const user = (dbSmtp.user || process.env.SMTP_USER || '').trim();
  const pass = (dbSmtp.pass || process.env.SMTP_PASS || '').trim();
  const fromName = (dbSmtp.fromName || process.env.SMTP_FROM_NAME || 'Oduc Billetterie').trim();
  const fromEmail = (
    dbSmtp.fromEmail ||
    process.env.SMTP_FROM ||
    user ||
    siteEmail ||
    'no-reply@oduc.com'
  ).trim();
  const enabled =
    typeof dbSmtp.enabled === 'boolean' && dbSmtp.host
      ? dbSmtp.enabled
      : Boolean(host && user && pass);

  return {
    enabled,
    host,
    port,
    secure,
    user,
    pass,
    fromName,
    fromEmail,
    configured: Boolean(host && user && pass),
  };
};

const formatFcfa = (amount) =>
  `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Number(amount || 0))} FCFA`;

/**
 * Envoie immédiatement le billet PDF par email à l'acheteur dès que le paiement est confirmé.
 * Ne lève pas d'exception bloquante si le serveur SMTP n'est pas encore configuré.
 */
export const sendTicketPurchaseEmail = async (ticketOrder) => {
  if (!ticketOrder || ticketOrder.paymentStatus !== 'paid') {
    return { sent: false, reason: 'not-paid' };
  }
  if (ticketOrder.emailSent) {
    return { sent: true, alreadySent: true };
  }
  const to = String(ticketOrder.buyer?.email || '').trim();
  if (!to) {
    return { sent: false, reason: 'missing-email' };
  }

  const smtp = await getSmtpConfig();
  if (!smtp.enabled || !smtp.configured) {
    ticketOrder.emailError = 'Serveur SMTP non configuré (envoi email ignoré)';
    await ticketOrder.save().catch(() => {});
    console.warn(`[EMAIL] Envoi ignoré pour ${ticketOrder.ticketCode} : SMTP non configuré.`);
    return { sent: false, reason: 'smtp-not-configured' };
  }

  try {
    const { buffer, filename } = await resolveTicketPdfBuffer(ticketOrder);
    const snap = ticketOrder.ticketSnapshot || {};
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: { user: smtp.user, pass: smtp.pass },
    });

    const fromHeader = smtp.fromName
      ? `"${smtp.fromName.replace(/"/g, '')}" <${smtp.fromEmail}>`
      : smtp.fromEmail;

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;">
        <div style="background:linear-gradient(135deg,#0d9488,#0f766e);padding:24px;color:#ffffff;">
          <p style="margin:0;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;opacity:0.9;">Oduc Billetterie</p>
          <h1 style="margin:8px 0 0;font-size:22px;">Votre billet est prêt !</h1>
        </div>
        <div style="padding:24px;background:#ffffff;">
          <p style="margin-top:0;">Bonjour <strong>${ticketOrder.buyer?.fullName || 'Client'}</strong>,</p>
          <p>Merci pour votre achat. Vous trouverez ci-joint votre billet officiel au format <strong>PDF</strong>.</p>
          <div style="background:#f8fafc;border:1px dashed #0d9488;border-radius:12px;padding:16px;margin:18px 0;">
            <p style="margin:4px 0;"><strong>Événement :</strong> ${snap.concertTitle || 'Concert Oduc Live'}</p>
            <p style="margin:4px 0;"><strong>Billet :</strong> ${snap.title || 'Pass'} (${snap.tier || 'Standard'})</p>
            <p style="margin:4px 0;"><strong>Code d’accès :</strong> <span style="font-family:monospace;font-size:16px;color:#0d9488;font-weight:bold;">${ticketOrder.ticketCode}</span></p>
            ${snap.eventDate ? `<p style="margin:4px 0;"><strong>Date :</strong> ${snap.eventDate}</p>` : ''}
            ${snap.venue ? `<p style="margin:4px 0;"><strong>Lieu :</strong> ${snap.venue}</p>` : ''}
            <p style="margin:4px 0;"><strong>Quantité :</strong> ${ticketOrder.quantity}</p>
            <p style="margin:4px 0;"><strong>Montant payé :</strong> ${formatFcfa(ticketOrder.total)}</p>
          </div>
          <p style="font-size:13px;color:#475569;margin-bottom:0;">Conservez ce PDF et votre code d’accès pour l’entrée à l’événement. Vous pouvez également le retélécharger à tout moment depuis votre tableau de bord Oduc.</p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: fromHeader,
      to,
      subject: `Votre billet PDF — ${snap.title || 'Concert Oduc'} (${ticketOrder.ticketCode})`,
      text: [
        `Bonjour ${ticketOrder.buyer?.fullName || ''},`,
        `Votre paiement est confirmé. Voici les détails de votre billet :`,
        `- Événement : ${snap.concertTitle || 'Concert Oduc'}`,
        `- Billet : ${snap.title || ''} (${snap.tier || 'Standard'})`,
        `- Code d'accès : ${ticketOrder.ticketCode}`,
        `- Quantité : ${ticketOrder.quantity}`,
        `- Total payé : ${formatFcfa(ticketOrder.total)}`,
        `Votre billet PDF est joint à cet email.`,
      ].join('\n'),
      html,
      attachments: [
        {
          filename,
          content: buffer,
          contentType: 'application/pdf',
        },
      ],
    });

    ticketOrder.emailSent = true;
    ticketOrder.emailSentAt = new Date();
    ticketOrder.emailError = '';
    await ticketOrder.save();
    return { sent: true };
  } catch (err) {
    ticketOrder.emailError = err?.message || 'Erreur lors de l’envoi email';
    await ticketOrder.save().catch(() => {});
    console.error(`[EMAIL] Échec envoi billet ${ticketOrder.ticketCode}:`, err?.message);
    return { sent: false, reason: 'send-failed', error: err?.message };
  }
};

/**
 * Construit un pseudo-TicketOrder à partir d'une commande boutique contenant un billet
 * (ex: "Tickets CONCERT AGN") pour la génération / téléchargement / envoi PDF.
 */
export const buildTicketPayloadFromOrder = async (order) => {
  const ticketItem = (order.items || []).find((i) => isTicketLikeName(i.name)) || order.items?.[0];
  let pdfUrl = '';
  let pdfName = '';
  if (ticketItem?.product) {
    const prod = await Product.findById(ticketItem.product)
      .select('pdfUrl pdfName')
      .lean()
      .catch(() => null);
    if (prod?.pdfUrl) {
      pdfUrl = prod.pdfUrl;
      pdfName = prod.pdfName || '';
    }
  }
  if (!pdfUrl && ticketItem?.name) {
    const escaped = String(ticketItem.name).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matchedTicket = await Ticket.findOne({
      pdfUrl: { $exists: true, $ne: '' },
      $or: [
        { title: { $regex: `^${escaped}$`, $options: 'i' } },
        { concertTitle: { $regex: escaped, $options: 'i' } },
      ],
    })
      .select('pdfUrl pdfName')
      .lean()
      .catch(() => null);
    if (matchedTicket?.pdfUrl) {
      pdfUrl = matchedTicket.pdfUrl;
      pdfName = matchedTicket.pdfName || '';
    }
  }
  const totalQty = (order.items || []).reduce((sum, i) => sum + (i.quantity || 1), 0);

  return {
    ticketCode: order.orderNumber,
    quantity: totalQty,
    total: order.total,
    paymentMethod: order.paymentMethod,
    mobileMoneyOperator: order.mobileMoneyOperator || '',
    mobileMoneyPhone: order.mtnPhone || order.customer?.phone || '',
    paymentReference: order.ikeepayRef || order.sebpayTransactionId || order.orderNumber,
    ikeepayRef: order.ikeepayRef || '',
    sebpayTransactionId: order.sebpayTransactionId || '',
    paymentStatus: order.paymentStatus,
    buyer: {
      fullName: order.customer?.fullName || '',
      email: order.customer?.email || '',
      phone: order.customer?.phone || '',
    },
    ticketSnapshot: {
      title: ticketItem?.name || `Billet ${order.orderNumber}`,
      concertTitle: ticketItem?.name || 'Événement Oduc',
      tier: 'Billet Officiel',
      pdfUrl,
      pdfName,
    },
  };
};

export const sendOrderTicketEmail = async (order) => {
  if (!order || order.paymentStatus !== 'paid') return { sent: false, reason: 'not-paid' };
  const hasTicket = (order.items || []).some((i) => isTicketLikeName(i.name));
  if (!hasTicket) return { sent: false, reason: 'not-ticket-order' };

  const to = String(order.customer?.email || '').trim();
  if (!to) return { sent: false, reason: 'missing-email' };

  const smtp = await getSmtpConfig();
  if (!smtp.enabled || !smtp.configured) {
    return { sent: false, reason: 'smtp-not-configured' };
  }

  try {
    const payload = await buildTicketPayloadFromOrder(order);
    const { buffer, filename } = await resolveTicketPdfBuffer(payload);
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: { user: smtp.user, pass: smtp.pass },
    });
    const fromHeader = smtp.fromName
      ? `"${smtp.fromName.replace(/"/g, '')}" <${smtp.fromEmail}>`
      : smtp.fromEmail;

    await transporter.sendMail({
      from: fromHeader,
      to,
      subject: `Votre billet PDF — ${payload.ticketSnapshot.title} (${order.orderNumber})`,
      text: `Bonjour ${order.customer?.fullName || ''},\n\nVotre paiement est confirmé (${order.orderNumber}). Votre billet PDF est joint à cet email.`,
      attachments: [{ filename, content: buffer, contentType: 'application/pdf' }],
    });
    return { sent: true };
  } catch (err) {
    console.error(`[EMAIL] Échec envoi billet commande ${order.orderNumber}:`, err?.message);
    return { sent: false, error: err?.message };
  }
};
