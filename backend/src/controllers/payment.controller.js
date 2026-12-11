import Setting from '../models/Setting.model.js';
import {
  applyIkeepayVerification,
  findSaleByOrderId,
  getIkeepayConfig,
  maskSecret,
  verifyIkeepayTransaction,
} from '../services/ikeepay.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ok } from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getPublicIkeepayConfig = asyncHandler(async (_req, res) => {
  const cfg = await getIkeepayConfig();
  ok(res, {
    ikeepay: {
      enabled: Boolean(cfg.enabled && cfg.publicKey),
      configured: cfg.configured,
      publicKey: cfg.enabled && cfg.publicKey ? cfg.publicKey : '',
      currency: cfg.currency || 'XOF',
    },
  });
});

export const getAdminIkeepaySettings = asyncHandler(async (_req, res) => {
  const cfg = await getIkeepayConfig();
  ok(res, {
    ikeepay: {
      enabled: cfg.enabled,
      publicKey: cfg.publicKey,
      hasSecretKey: Boolean(cfg.secretKey),
      secretKeyMasked: maskSecret(cfg.secretKey),
      currency: cfg.currency || 'XOF',
      configured: cfg.configured,
    },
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
  ok(
    res,
    {
      ikeepay: {
        enabled: cfg.enabled,
        publicKey: cfg.publicKey,
        hasSecretKey: Boolean(cfg.secretKey),
        secretKeyMasked: maskSecret(cfg.secretKey),
        currency: cfg.currency,
        configured: cfg.configured,
      },
    },
    'Paramètres Ikeepay enregistrés'
  );
});

export const verifyIkeepayPayment = asyncHandler(async (req, res) => {
  const { orderId, reference } = req.body;
  const sale = await findSaleByOrderId(orderId);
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
  const refToCheck = reference || sale.record.ikeepayRef || orderId;
  const verifiedData = await verifyIkeepayTransaction(refToCheck, cfg.secretKey);
  const result = await applyIkeepayVerification({
    orderId,
    ikeepayRef: reference || verifiedData?.ikeepay_ref || '',
    verifiedData,
  });

  ok(res, result, result.paid ? 'Paiement Ikeepay confirmé' : 'Statut vérifié');
});

export const handleIkeepayWebhook = asyncHandler(async (req, res) => {
  const { event, ikeepay_ref: ikeepayRef, order_id: orderId, status } = req.body || {};

  if (!orderId && !ikeepayRef) {
    throw new ApiError(400, 'Payload webhook invalide : order_id ou ikeepay_ref requis');
  }

  const sale = await findSaleByOrderId(orderId);
  if (!sale) {
    throw new ApiError(404, `Commande introuvable (${orderId})`);
  }

  if (sale.record.paymentStatus === 'paid') {
    return ok(res, { received: true, alreadyPaid: true, orderId }, 'Webhook déjà traité');
  }

  const cfg = await getIkeepayConfig();
  const verifiedData = await verifyIkeepayTransaction(ikeepayRef || orderId, cfg.secretKey);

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
