import crypto from 'node:crypto';
import Setting from '../models/Setting.model.js';
import Order from '../models/Order.model.js';
import TicketOrder from '../models/TicketOrder.model.js';
import { findSaleByOrderId, maskSecret } from './ikeepay.service.js';
import { sendTicketPurchaseEmail, sendOrderTicketEmail } from './email.service.js';
import { ApiError } from '../utils/ApiError.js';

const SEBPAY_LIVE_BASE = 'https://newapi.sebpay.bj/api/v1';
const SEBPAY_SANDBOX_BASE = 'https://api.sandbox.sebpay.bj/api/v1';

export const getSebpayBaseUrl = (publicKey = '') =>
  String(publicKey).trim().startsWith('pk_test_') ? SEBPAY_SANDBOX_BASE : SEBPAY_LIVE_BASE;

export const getSebpayConfig = async () => {
  const doc = await Setting.findOne({ key: 'global' }).lean();
  const dbCfg = doc?.sebpay || {};
  const publicKey = (dbCfg.publicKey || process.env.SEBPAY_PUBLIC_KEY || '').trim();
  const secretKey = (dbCfg.secretKey || process.env.SEBPAY_SECRET_KEY || '').trim();
  const webhookSecret = (dbCfg.webhookSecret || process.env.SEBPAY_WEBHOOK_SECRET || '').trim();
  const currency = (dbCfg.currency || process.env.SEBPAY_CURRENCY || 'XOF').trim().toUpperCase();
  const enabled = typeof dbCfg.enabled === 'boolean' ? dbCfg.enabled : false;

  return {
    enabled,
    publicKey,
    secretKey,
    webhookSecret,
    currency,
    configured: Boolean(publicKey && secretKey),
    environment: publicKey.startsWith('pk_test_') ? 'sandbox' : 'live',
    maskSecret,
  };
};

export const findSaleBySebpayRef = async ({ orderId, checkoutSessionId }) => {
  if (orderId) {
    const byOrder = await findSaleByOrderId(orderId);
    if (byOrder) return byOrder;
  }
  if (checkoutSessionId) {
    const order = await Order.findOne({ sebpaySessionId: checkoutSessionId });
    if (order) return { type: 'order', record: order };
    const ticketOrder = await TicketOrder.findOne({ sebpaySessionId: checkoutSessionId });
    if (ticketOrder) return { type: 'ticket', record: ticketOrder };
  }
  return null;
};

export const createSebpayCheckoutSession = async ({ orderId, origin = '' }) => {
  const cfg = await getSebpayConfig();
  if (!cfg.enabled || !cfg.publicKey || !cfg.secretKey) {
    throw new ApiError(400, 'Le paiement SEBPAY n’est pas configuré ou activé par l’administrateur');
  }

  const sale = await findSaleByOrderId(orderId);
  if (!sale) throw new ApiError(404, `Commande introuvable (${orderId})`);
  const { type, record } = sale;

  if (record.paymentStatus === 'paid') {
    throw new ApiError(400, 'Cette commande est déjà payée');
  }

  const frontendOrigin = (
    origin ||
    process.env.FRONTEND_URL?.split(',')[0] ||
    'https://oduc.vercel.app'
  )
    .trim()
    .replace(/\/+$/, '');

  const backendUrl = String(process.env.BACKEND_URL || '').trim().replace(/\/+$/, '');
  const callbackUrl = /^https:\/\//i.test(backendUrl)
    ? `${backendUrl}/api/webhooks/sebpay`
    : undefined;

  const customerName =
    type === 'ticket' ? record.buyer?.fullName : record.customer?.fullName;
  const customerEmail =
    type === 'ticket' ? record.buyer?.email : record.customer?.email;
  const customerPhone =
    type === 'ticket' ? record.buyer?.phone : record.customer?.phone;

  const description =
    type === 'ticket'
      ? `Billet ${record.ticketSnapshot?.title || orderId}`.slice(0, 255)
      : `Commande Oduc ${orderId}`.slice(0, 255);

  const payload = {
    amount: Number(record.total),
    currency: cfg.currency || 'XOF',
    redirect_url: `${frontendOrigin}/paiement/sebpay/retour?order_id=${encodeURIComponent(orderId)}`,
    cancel_url: `${frontendOrigin}/paiement/sebpay/retour?order_id=${encodeURIComponent(orderId)}&cancelled=1`,
    external_reference: orderId,
    description,
    metadata: { order_id: orderId, sale_type: type },
  };

  if (callbackUrl) payload.callback_url = callbackUrl;
  if (customerName) payload.customer_name = String(customerName).slice(0, 120);
  if (customerEmail) payload.customer_email = String(customerEmail).slice(0, 120);
  if (customerPhone && /^[+\d]/.test(String(customerPhone).trim())) {
    payload.customer_phone = String(customerPhone).trim().slice(0, 30);
  }

  const baseUrl = getSebpayBaseUrl(cfg.publicKey);
  const response = await fetch(`${baseUrl}/checkout/sessions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Public-Key': cfg.publicKey,
      'X-Secret-Key': cfg.secretKey,
    },
    body: JSON.stringify(payload),
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || !data?.checkout_url) {
    throw new ApiError(
      response.status >= 500 ? 502 : 400,
      data?.message || data?.error || `Erreur SEBPAY (${response.status})`
    );
  }

  record.sebpaySessionId = data.id || record.sebpaySessionId;
  await record.save();

  return {
    sessionId: data.id,
    checkoutUrl: data.checkout_url,
    status: data.status,
    expiresAt: data.expires_at,
    orderId,
    type,
  };
};

export const retrieveSebpaySession = async (idOrReference) => {
  if (!idOrReference) throw new ApiError(400, 'Identifiant de session SEBPAY requis');
  const cfg = await getSebpayConfig();
  if (!cfg.publicKey || !cfg.secretKey) {
    throw new ApiError(400, 'Clés API SEBPAY manquantes');
  }

  const baseUrl = getSebpayBaseUrl(cfg.publicKey);
  const response = await fetch(
    `${baseUrl}/checkout/sessions/${encodeURIComponent(idOrReference)}`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Public-Key': cfg.publicKey,
        'X-Secret-Key': cfg.secretKey,
      },
    }
  );

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok || !data) {
    throw new ApiError(
      response.status >= 500 ? 502 : 400,
      data?.message || `Vérification SEBPAY échouée (${response.status})`
    );
  }

  return data;
};

export const applySebpaySessionResult = async ({ sale, session, eventId = '' }) => {
  const { type, record } = sale;

  if (eventId && record.sebpayEventId && record.sebpayEventId === eventId) {
    return {
      type,
      record,
      paid: record.paymentStatus === 'paid',
      status: session?.transaction_status || session?.status || record.paymentStatus,
      alreadyProcessed: true,
    };
  }

  const txStatus = String(session?.transaction_status || '').trim().toLowerCase();
  const sessStatus = String(session?.status || '').trim().toLowerCase();
  const approvedStatuses = new Set(['approved', 'completed', 'paid', 'success', 'succeeded']);
  const isApproved =
    approvedStatuses.has(txStatus) || (approvedStatuses.has(sessStatus) && !['rejected', 'failed', 'expired', 'cancelled'].includes(txStatus));
  const isRejected = ['rejected', 'failed', 'cancelled'].includes(txStatus) || sessStatus === 'expired';

  if (session?.id) record.sebpaySessionId = session.id;
  if (session?.transaction_id) record.sebpayTransactionId = session.transaction_id;
  if (eventId) record.sebpayEventId = eventId;

  if (isApproved) {
    if (
      session?.amount !== undefined &&
      Number.isFinite(Number(session.amount)) &&
      Number(session.amount) < Number(record.total) * 0.95
    ) {
      throw new ApiError(400, 'Montant SEBPAY inférieur au montant de la commande');
    }

    const wasPaid = record.paymentStatus === 'paid';
    record.paymentStatus = 'paid';
    if (type === 'order' && record.status === 'pending') {
      record.status = 'confirmed';
    }
    await record.save();
    if (!wasPaid) {
      try {
        if (type === 'ticket') {
          await sendTicketPurchaseEmail(record);
        } else if (type === 'order') {
          await sendOrderTicketEmail(record);
        }
      } catch (err) {
        console.warn('[SEBPAY] Envoi email post-paiement échoué :', err?.message);
      }
    }
    return {
      type,
      record,
      paid: true,
      status: 'approved',
      sessionId: record.sebpaySessionId,
      transactionId: record.sebpayTransactionId,
    };
  }

  if (isRejected && record.paymentStatus === 'pending') {
    record.paymentStatus = 'failed';
    await record.save();
    return {
      type,
      record,
      paid: false,
      status: txStatus || sessStatus,
      sessionId: record.sebpaySessionId,
      transactionId: record.sebpayTransactionId,
    };
  }

  await record.save();
  return {
    type,
    record,
    paid: record.paymentStatus === 'paid',
    status: txStatus || sessStatus || record.paymentStatus,
    sessionId: record.sebpaySessionId,
    transactionId: record.sebpayTransactionId,
  };
};

/**
 * Vérifie l'en-tête X-SebPay-Webhook-Signature : `t=<unix>,v1=<hmac_hex>[,v1=<old_hmac_hex>]`.
 */
export const verifySebpayWebhookSignature = (rawBody, signatureHeader, webhookSecret) => {
  if (!webhookSecret) return true;
  if (!signatureHeader || !rawBody) return false;

  const parts = String(signatureHeader)
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  let timestamp = '';
  const signatures = [];
  for (const part of parts) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (k === 't') timestamp = v;
    if (k === 'v1') signatures.push(v);
  }

  if (!timestamp || signatures.length === 0) return false;

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - tsNum) > 300) return false;

  const rawBuf = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody), 'utf8');
  const signedPayload = Buffer.concat([Buffer.from(`${timestamp}.`, 'utf8'), rawBuf]);
  const expectedHex = crypto
    .createHmac('sha256', webhookSecret)
    .update(signedPayload)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'hex');

  return signatures.some((sig) => {
    try {
      const sigBuf = Buffer.from(sig, 'hex');
      if (sigBuf.length !== expectedBuf.length) return false;
      return crypto.timingSafeEqual(sigBuf, expectedBuf);
    } catch {
      return false;
    }
  });
};
