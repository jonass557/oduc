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

export const findSaleByOrderId = async (orderId) => {
  if (!orderId) return null;
  const order = await Order.findOne({ orderNumber: orderId });
  if (order) return { type: 'order', record: order };

  const ticketOrder = await TicketOrder.findOne({ ticketCode: orderId });
  if (ticketOrder) return { type: 'ticket', record: ticketOrder };

  return null;
};

export const applyIkeepayVerification = async ({ orderId, ikeepayRef = '', verifiedData }) => {
  const targetOrderId = verifiedData?.order_id || orderId;
  const sale = await findSaleByOrderId(targetOrderId);
  if (!sale) throw new ApiError(404, `Commande introuvable (${targetOrderId})`);

  const { type, record } = sale;
  const ref = verifiedData?.ikeepay_ref || ikeepayRef || record.ikeepayRef || '';
  const status = String(verifiedData?.status || '').toLowerCase();
  const event = String(verifiedData?.event || '').toLowerCase();

  const isCompleted = status === 'completed' || event === 'payment.success';
  const isFailed = ['failed', 'cancelled', 'expired'].includes(status) || event === 'payment.failed';

  if (isCompleted) {
    const cfg = await getIkeepayConfig();
    const rate = getUsdRateForCurrency(cfg.currency || 'XOF');
    const verifiedCurrency = String(verifiedData?.currency || '').trim().toUpperCase();

    if (
      verifiedData?.amount !== undefined &&
      Number.isFinite(Number(verifiedData.amount))
    ) {
      const rawVerifiedAmount = Number(verifiedData.amount);
      const comparableAmount =
        verifiedCurrency === 'USD' && rate > 1
          ? rawVerifiedAmount * rate
          : rawVerifiedAmount;

      // Tolérance de 5% pour absorber les arrondis de conversion USD <-> FCFA
      if (comparableAmount < Number(record.total) * 0.95) {
        throw new ApiError(400, 'Montant vérifié inférieur au montant de la commande');
      }
    }

    record.paymentStatus = 'paid';
    if (ref) record.ikeepayRef = ref;
    if (type === 'order' && record.status === 'pending') {
      record.status = 'confirmed';
    }
    await record.save();
    if (type === 'ticket') {
      await sendTicketPurchaseEmail(record);
    } else if (type === 'order') {
      await sendOrderTicketEmail(record);
    }
    return { type, record, paid: true, status: 'completed', ikeepayRef: ref };
  }

  if (isFailed) {
    record.paymentStatus = status === 'cancelled' ? 'cancelled' : 'failed';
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
