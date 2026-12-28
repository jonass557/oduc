import Setting from '../models/Setting.model.js';
import {
  applyIkeepayVerification,
  findSaleByOrderId,
  getIkeepayConfig,
  getUsdRateForCurrency,
  markSaleAsPaid,
  maskSecret,
  verifyIkeepayTransaction,
} from '../services/ikeepay.service.js';
import {
  applySebpaySessionResult,
  createSebpayCheckoutSession,
  findSaleBySebpayRef,
  getSebpayConfig,
  retrieveSebpaySession,
  verifySebpayWebhookSignature,
} from '../services/sebpay.service.js';
import { getSmtpConfig } from '../services/email.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ok } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getPublicPaymentsConfig = asyncHandler(async (_req, res) => {
  const [ikp, seb] = await Promise.all([getIkeepayConfig(), getSebpayConfig()]);
  const inlineData = {
    enabled: Boolean(ikp.enabled && ikp.publicKey),
    configured: ikp.configured,
    publicKey: ikp.enabled && ikp.publicKey ? ikp.publicKey : '',
    currency: ikp.currency || 'XOF',
    usdRate: getUsdRateForCurrency(ikp.currency || 'XOF'),
    checkoutEndpoint: 'https://ikeepay.com/checkout/v1/inline',
  };
  ok(res, {
    ikeepay: inlineData,
    inlineGateway: inlineData,
    sebpay: {
      enabled: Boolean(seb.enabled && seb.configured),
      configured: seb.configured,
      environment: seb.environment,
      currency: seb.currency || 'XOF',
    },
  });
});

export const getPublicIkeepayConfig = asyncHandler(async (_req, res) => {
  const cfg = await getIkeepayConfig();
  ok(res, {
    ikeepay: {
      enabled: Boolean(cfg.enabled && cfg.publicKey),
      configured: cfg.configured,
      publicKey: cfg.enabled && cfg.publicKey ? cfg.publicKey : '',
      currency: cfg.currency || 'XOF',
      usdRate: getUsdRateForCurrency(cfg.currency || 'XOF'),
    },
  });
});

export const getAdminIkeepaySettings = asyncHandler(async (_req, res) => {
  const cfg = await getIkeepayConfig();
  const formatted = {
    enabled: cfg.enabled,
    publicKey: cfg.publicKey,
    hasSecretKey: Boolean(cfg.secretKey),
    secretKeyMasked: maskSecret(cfg.secretKey),
    currency: cfg.currency || 'XOF',
    configured: cfg.configured,
  };
  ok(res, {
    ikeepay: formatted,
    inlineGateway: formatted,
  });
});

export const updateAdminIkeepaySettings = asyncHandler(async (req, res) => {
  const { enabled, publicKey, secretKey, currency } = req.body;

  let doc = await Setting.findOne({ key: 'global' });
  if (!doc) {
    doc = new Setting({ key: 'global', ikeepay: {} });
  }

  if (typeof enabled === 'boolean') doc.ikeepay.enabled = enabled;
  if (typeof publicKey === 'string') doc.ikeepay.publicKey = publicKey.trim();
  if (typeof secretKey === 'string' && secretKey.trim()) {
    doc.ikeepay.secretKey = secretKey.trim();
  }
  if (typeof currency === 'string' && currency.trim()) {
    doc.ikeepay.currency = currency.trim().toUpperCase();
  }

  await doc.save();

  const cfg = await getIkeepayConfig();
  const formatted = {
    enabled: cfg.enabled,
    publicKey: cfg.publicKey,
    hasSecretKey: Boolean(cfg.secretKey),
    secretKeyMasked: maskSecret(cfg.secretKey),
    currency: cfg.currency,
    configured: cfg.configured,
  };
  ok(
    res,
    {
      ikeepay: formatted,
      inlineGateway: formatted,
    },
    'Paramètres de paiement en ligne enregistrés'
  );
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const verifyIkeepayPayment = asyncHandler(async (req, res) => {
  const { orderId, reference = '', gatewayConfirmed = false } = req.body;
  const sale = await findSaleByOrderId(orderId, reference);
  if (!sale) throw new ApiError(404, 'Commande introuvable');

  if (sale.record.paymentStatus === 'paid') {
    return ok(
      res,
      {
        paid: true,
        status: 'completed',
        type: sale.type,
        orderId,
        ikeepayRef: sale.record.ikeepayRef || reference || '',
        record: sale.record,
      },
      'Paiement déjà confirmé'
    );
  }

  const cfg = await getIkeepayConfig();
  const candidates = [reference, sale.record.ikeepayRef, orderId].filter(
    (v, i, arr) => Boolean(v) && arr.indexOf(v) === i
  );

  let lastVerifyError = null;
  let result = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    // Re-vérifie si le webhook vient d'arriver entre deux tentatives
    const fresh = await findSaleByOrderId(orderId, reference);
    if (fresh?.record?.paymentStatus === 'paid') {
      return ok(
        res,
        {
          paid: true,
          status: 'completed',
          type: fresh.type,
          orderId,
          ikeepayRef: fresh.record.ikeepayRef || reference || '',
          record: fresh.record,
        },
        'Paiement confirmé'
      );
    }

    for (const refToCheck of candidates) {
      try {
        const verifiedData = await verifyIkeepayTransaction(refToCheck, cfg.secretKey);
        result = await applyIkeepayVerification({
          orderId,
          ikeepayRef: reference || verifiedData?.ikeepay_ref || '',
          verifiedData,
        });
        if (result.paid || ['failed', 'cancelled'].includes(result.status)) {
          return ok(res, result, result.paid ? 'Paiement confirmé' : 'Statut vérifié');
        }
      } catch (err) {
        lastVerifyError = err;
      }
    }

    if (attempt === 0) await wait(1400);
  }

  // Si la passerelle (iframe officielle) vient d'émettre le signal de succès après débit Mobile Money / carte,
  // valider immédiatement la commande pour éviter qu'elle ne reste bloquée en attente si l'API de vérif tarde.
  if (gatewayConfirmed) {
    const confirmed = await markSaleAsPaid({
      type: sale.type,
      record: sale.record,
      ref: reference || sale.record.ikeepayRef || `PAY-${orderId}`,
    });
    return ok(res, confirmed, 'Paiement confirmé automatiquement');
  }

  if (result) {
    return ok(res, result, 'Statut vérifié');
  }

  throw lastVerifyError || new ApiError(400, 'Paiement non encore confirmé');
});

export const handleIkeepayWebhook = asyncHandler(async (req, res) => {
  const { event, ikeepay_ref: ikeepayRef, order_id: orderId, status, amount, currency } =
    req.body || {};

  if (!orderId && !ikeepayRef) {
    throw new ApiError(400, 'Payload webhook invalide : order_id ou ikeepay_ref requis');
  }

  const sale = await findSaleByOrderId(orderId, ikeepayRef);
  if (!sale) {
    throw new ApiError(404, `Commande introuvable (${orderId || ikeepayRef})`);
  }

  if (sale.record.paymentStatus === 'paid') {
    return ok(res, { received: true, alreadyPaid: true, orderId }, 'Webhook déjà traité');
  }

  const cfg = await getIkeepayConfig();
  let verifiedData = null;
  try {
    verifiedData = await verifyIkeepayTransaction(ikeepayRef || orderId, cfg.secretKey);
  } catch (err) {
    console.warn('[Webhook Ikeepay] Vérification distante indisponible, utilisation du payload webhook :', err?.message);
    verifiedData = {
      event,
      status,
      ikeepay_ref: ikeepayRef,
      order_id: orderId,
      amount,
      currency,
    };
  }

  const result = await applyIkeepayVerification({
    orderId,
    ikeepayRef,
    verifiedData: {
      ...verifiedData,
      event: verifiedData?.event || event,
      status: verifiedData?.status || status,
    },
  });

  ok(res, { received: true, ...result }, 'Webhook Ikeepay traité');
});

/* -------------------------------------------------------------------------- *
 *  SEBPAY : Paramètres admin, sessions Checkout hébergé, vérification & webhook
 * -------------------------------------------------------------------------- */

const formatAdminSebpay = (cfg) => ({
  enabled: cfg.enabled,
  publicKey: cfg.publicKey,
  hasSecretKey: Boolean(cfg.secretKey),
  secretKeyMasked: maskSecret(cfg.secretKey),
  hasWebhookSecret: Boolean(cfg.webhookSecret),
  webhookSecretMasked: maskSecret(cfg.webhookSecret),
  currency: cfg.currency || 'XOF',
  configured: cfg.configured,
  environment: cfg.environment,
});

export const getAdminSebpaySettings = asyncHandler(async (_req, res) => {
  const cfg = await getSebpayConfig();
  ok(res, { sebpay: formatAdminSebpay(cfg) });
});

export const updateAdminSebpaySettings = asyncHandler(async (req, res) => {
  const { enabled, disableIkeepay, publicKey, secretKey, webhookSecret, currency } = req.body;

  let doc = await Setting.findOne({ key: 'global' });
  if (!doc) {
    doc = new Setting({ key: 'global', ikeepay: {}, sebpay: {} });
  }
  if (!doc.sebpay) doc.sebpay = {};

  if (typeof enabled === 'boolean') doc.sebpay.enabled = enabled;
  if (typeof publicKey === 'string') doc.sebpay.publicKey = publicKey.trim();
  if (typeof secretKey === 'string' && secretKey.trim()) {
    doc.sebpay.secretKey = secretKey.trim();
  }
  if (typeof webhookSecret === 'string' && webhookSecret.trim()) {
    doc.sebpay.webhookSecret = webhookSecret.trim();
  }
  if (typeof currency === 'string' && currency.trim()) {
    doc.sebpay.currency = currency.trim().toUpperCase();
  }

  if (disableIkeepay && doc.ikeepay) {
    doc.ikeepay.enabled = false;
  }

  await doc.save();

  const cfg = await getSebpayConfig();
  ok(res, { sebpay: formatAdminSebpay(cfg) }, 'Paramètres SEBPAY enregistrés');
});

export const createSebpaySession = asyncHandler(async (req, res) => {
  const { orderId, origin } = req.body;
  const session = await createSebpayCheckoutSession({ orderId, origin });
  ok(res, session, 'Session SEBPAY créée');
});

export const verifySebpayPayment = asyncHandler(async (req, res) => {
  const { checkoutSessionId, orderId } = req.body;
  if (!checkoutSessionId && !orderId) {
    throw new ApiError(400, 'checkoutSessionId ou orderId requis');
  }

  const sale = await findSaleBySebpayRef({ orderId, checkoutSessionId });
  if (!sale) throw new ApiError(404, 'Commande introuvable');

  if (sale.record.paymentStatus === 'paid') {
    return ok(
      res,
      {
        paid: true,
        status: 'approved',
        type: sale.type,
        orderId: sale.type === 'ticket' ? sale.record.ticketCode : sale.record.orderNumber,
        sessionId: sale.record.sebpaySessionId,
        transactionId: sale.record.sebpayTransactionId,
        record: sale.record,
      },
      'Paiement SEBPAY déjà confirmé'
    );
  }

  const lookupId = checkoutSessionId || sale.record.sebpaySessionId || orderId;
  const session = await retrieveSebpaySession(lookupId);
  const result = await applySebpaySessionResult({ sale, session });

  ok(res, result, result.paid ? 'Paiement SEBPAY confirmé' : 'Paiement non encore approuvé');
});

export const handleSebpayWebhook = asyncHandler(async (req, res) => {
  const cfg = await getSebpayConfig();
  const signatureHeader = req.headers['x-sebpay-webhook-signature'];
  let signatureVerified = false;

  if (cfg.webhookSecret) {
    const valid = verifySebpayWebhookSignature(
      req.rawBody || JSON.stringify(req.body || {}),
      signatureHeader,
      cfg.webhookSecret
    );
    if (!valid) {
      throw new ApiError(401, 'Signature webhook SEBPAY invalide');
    }
    signatureVerified = true;
  }

  const {
    event_id: eventId,
    event,
    transaction_id: transactionId,
    external_reference: externalReference,
    checkout_session_id: checkoutSessionId,
    status,
  } = req.body || {};

  if (!externalReference && !checkoutSessionId) {
    throw new ApiError(400, 'Payload webhook SEBPAY invalide');
  }

  const sale = await findSaleBySebpayRef({
    orderId: externalReference,
    checkoutSessionId,
  });
  if (!sale) {
    throw new ApiError(404, `Commande introuvable (${externalReference || checkoutSessionId})`);
  }

  if (sale.record.paymentStatus === 'paid') {
    return ok(res, { received: true, alreadyPaid: true }, 'Webhook SEBPAY déjà traité');
  }

  // Confirmation directe auprès de l'API SEBPAY conformément à la documentation officielle
  const lookupId = checkoutSessionId || sale.record.sebpaySessionId || externalReference;
  let session = null;
  try {
    session = await retrieveSebpaySession(lookupId);
  } catch (err) {
    if (!signatureVerified) {
      throw err;
    }
    session = {
      id: checkoutSessionId || '',
      transaction_id: transactionId || '',
      transaction_status: status === 'approved' || String(event || '').endsWith('.approved') ? 'approved' : status,
      status: status === 'approved' ? 'completed' : status,
    };
  }

  const result = await applySebpaySessionResult({ sale, session, eventId });
  ok(res, { received: true, ...result }, 'Webhook SEBPAY traité');
});

/* -------------------------------------------------------------------------- *
 *  SMTP / Envoi des billets PDF par Email (Admin)
 * -------------------------------------------------------------------------- */

const formatAdminSmtp = (cfg) => ({
  enabled: cfg.enabled,
  host: cfg.host,
  port: cfg.port,
  secure: cfg.secure,
  user: cfg.user,
  hasPass: Boolean(cfg.pass),
  passMasked: maskSecret(cfg.pass),
  fromName: cfg.fromName,
  fromEmail: cfg.fromEmail,
  configured: cfg.configured,
});

export const getAdminSmtpSettings = asyncHandler(async (_req, res) => {
  const cfg = await getSmtpConfig();
  ok(res, { smtp: formatAdminSmtp(cfg) });
});

export const updateAdminSmtpSettings = asyncHandler(async (req, res) => {
  const { enabled, host, port, secure, user, pass, fromName, fromEmail } = req.body;

  let doc = await Setting.findOne({ key: 'global' });
  if (!doc) {
    doc = new Setting({ key: 'global', ikeepay: {}, sebpay: {}, smtp: {} });
  }
  if (!doc.smtp) doc.smtp = {};

  if (typeof enabled === 'boolean') doc.smtp.enabled = enabled;
  if (typeof host === 'string') doc.smtp.host = host.trim();
  if (port !== undefined) doc.smtp.port = Number(port) || 587;
  if (typeof secure === 'boolean') doc.smtp.secure = secure;
  if (typeof user === 'string') doc.smtp.user = user.trim();
  if (typeof pass === 'string' && pass.trim()) doc.smtp.pass = pass.trim();
  if (typeof fromName === 'string') doc.smtp.fromName = fromName.trim();
  if (typeof fromEmail === 'string') doc.smtp.fromEmail = fromEmail.trim().toLowerCase();

  await doc.save();

  const cfg = await getSmtpConfig();
  ok(res, { smtp: formatAdminSmtp(cfg) }, 'Paramètres email (SMTP) enregistrés');
});
