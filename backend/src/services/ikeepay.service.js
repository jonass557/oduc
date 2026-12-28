import Setting from '../models/Setting.model.js';
import Order from '../models/Order.model.js';
import TicketOrder from '../models/TicketOrder.model.js';
import { sendTicketPurchaseEmail, sendOrderTicketEmail } from './email.service.js';
import { ApiError } from '../utils/ApiError.js';

const IKEEPAY_API_BASE = 'https://api.ikeepay.com';

const USD_RATES = {
  USD: 1,
  XOF: 575,
  XAF: 575,
  EUR: 0.923,
};

const PAID_STATUSES = new Set([
  'completed',
  'paid',
  'success',
  'successful',
  'succeeded',
  'approved',
  'settled',
]);

const PAID_EVENTS = new Set([
  'payment.success',
  'payment.completed',
  'payment.approved',
  'charge.succeeded',
  'transaction.approved',
  'transaction.completed',
]);

const FAILED_STATUSES = new Set(['failed', 'cancelled', 'canceled', 'expired', 'rejected', 'declined']);

export const getUsdRateForCurrency = (currency = 'XOF') => {
  const code = String(currency || 'XOF').trim().toUpperCase();
  return USD_RATES[code] || 575;
};

export const maskSecret = (value = '') => {
  const s = String(value || '').trim();
  if (!s) return '';
  if (s.length <= 8) return '••••••••';
  return `${s.slice(0, 6)}••••${s.slice(-4)}`;
};

export const getIkeepayConfig = async () => {
  const doc = await Setting.findOne({ key: 'global' }).lean();
  const dbCfg = doc?.ikeepay || {};
  const publicKey = (dbCfg.publicKey || process.env.IKEEPAY_PUBLIC_KEY || '').trim();
  const secretKey = (dbCfg.secretKey || process.env.IKEEPAY_SECRET_KEY || '').trim();
  const currency = (dbCfg.currency || process.env.IKEEPAY_CURRENCY || 'XOF').trim().toUpperCase();
  const enabled = typeof dbCfg.enabled === 'boolean' ? dbCfg.enabled : Boolean(publicKey);

  return {
    enabled,
    publicKey,
    secretKey,
    currency,
    configured: Boolean(publicKey),
  };
};

export const verifyIkeepayTransaction = async (reference, secretKey = '') => {
  if (!reference) throw new ApiError(400, 'Référence de transaction manquante');
  const url = `${IKEEPAY_API_BASE}/checkout-verify/${encodeURIComponent(reference)}`;

  const headers = { Accept: 'application/json' };
  if (secretKey) headers.Authorization = `Bearer ${secretKey}`;

  let response = await fetch(url, { method: 'GET', headers });

  // Si le endpoint checkout-verify n'attend pas d'en-tête Bearer, on retente sans Authorization.
  if ((response.status === 401 || response.status === 403) && secretKey) {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(
      response.status >= 500 ? 502 : 400,
      data?.message || `Vérification du paiement échouée (${response.status})`
    );
  }

  return data;
};

export const findSaleByOrderId = async (orderId, ikeepayRef = '') => {
  if (orderId) {
    const order = await Order.findOne({ orderNumber: orderId });
    if (order) return { type: 'order', record: order };

    const ticketOrder = await TicketOrder.findOne({ ticketCode: orderId });
    if (ticketOrder) return { type: 'ticket', record: ticketOrder };
  }

  if (ikeepayRef) {
    const orderByRef = await Order.findOne({ ikeepayRef });
    if (orderByRef) return { type: 'order', record: orderByRef };

    const ticketByRef = await TicketOrder.findOne({ ikeepayRef });
    if (ticketByRef) return { type: 'ticket', record: ticketByRef };
  }

  return null;
};

const unwrapVerifiedData = (raw) => {
  if (!raw || typeof raw !== 'object') return {};
  if (raw.data && typeof raw.data === 'object') return { ...raw, ...raw.data };
  if (raw.transaction && typeof raw.transaction === 'object') return { ...raw, ...raw.transaction };
  return raw;
};

export const markSaleAsPaid = async ({ type, record, ref = '' }) => {
  const wasPaid = record.paymentStatus === 'paid';
  record.paymentStatus = 'paid';
  if (ref) {
    record.ikeepayRef = ref;
    if (type === 'ticket' && !record.paymentReference) {
      record.paymentReference = ref;
    }
  }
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
      console.warn('[Payment] Envoi email post-paiement échoué :', err?.message);
    }
  }

  return { type, record, paid: true, status: 'completed', ikeepayRef: record.ikeepayRef || ref };
};

export const applyIkeepayVerification = async ({ orderId, ikeepayRef = '', verifiedData }) => {
  const normalized = unwrapVerifiedData(verifiedData);
  const targetOrderId = normalized?.order_id || orderId;
  const ref =
    normalized?.ikeepay_ref ||
    normalized?.reference ||
    normalized?.transaction_id ||
    ikeepayRef ||
    '';

  const sale = await findSaleByOrderId(targetOrderId, ref);
  if (!sale) throw new ApiError(404, `Commande introuvable (${targetOrderId || ref})`);

  const { type, record } = sale;
  const status = String(normalized?.status || normalized?.payment_status || '').trim().toLowerCase();
  const event = String(normalized?.event || '').trim().toLowerCase();

  const isCompleted = PAID_STATUSES.has(status) || PAID_EVENTS.has(event);
  const isFailed = FAILED_STATUSES.has(status) || event === 'payment.failed';

  if (isCompleted) {
    const cfg = await getIkeepayConfig();
    const rate = getUsdRateForCurrency(cfg.currency || 'XOF');
    const verifiedCurrency = String(normalized?.currency || '').trim().toUpperCase();

    if (
      normalized?.amount !== undefined &&
      Number.isFinite(Number(normalized.amount)) &&
      Number(record.total) > 0
    ) {
      const rawVerifiedAmount = Number(normalized.amount);
      const comparableAmount =
        verifiedCurrency === 'USD' && rate > 1
          ? rawVerifiedAmount * rate
          : rawVerifiedAmount;

      // Tolérance de taux de change USD <-> FCFA (XAF/XOF)
      const tolerance = verifiedCurrency === 'USD' ? 0.75 : 0.9;
      if (comparableAmount < Number(record.total) * tolerance) {
        throw new ApiError(400, 'Montant vérifié inférieur au montant de la commande');
      }
    }

    return markSaleAsPaid({ type, record, ref });
  }

  if (isFailed) {
    record.paymentStatus = status === 'cancelled' || status === 'canceled' ? 'cancelled' : 'failed';
    if (ref) record.ikeepayRef = ref;
    await record.save();
    return { type, record, paid: false, status, ikeepayRef: ref };
  }

  if (ref && !record.ikeepayRef) {
    record.ikeepayRef = ref;
    await record.save();
  }

  return {
    type,
    record,
    paid: record.paymentStatus === 'paid',
    status: status || record.paymentStatus,
    ikeepayRef: ref,
  };
};
