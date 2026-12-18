import fs from 'node:fs/promises';
import path from 'node:path';
import { uploadsDir } from './image.service.js';

const toPdfSafeText = (value = '') =>
  String(value || '')
    .replace(/[\r\n]+/g, ' ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');

const escapePdfLiteral = (value = '') =>
  toPdfSafeText(value)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

const formatAmount = (amount) =>
  `${Math.round(Number(amount || 0))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;

const OPERATOR_NAMES = {
  mtn: 'MTN MoMo',
  orange: 'Orange Money',
  moov: 'Moov Money',
  wave: 'Wave',
  sebpay: 'SEBPAY (Mobile Money)',
  ikeepay: 'Mobile Money en ligne',
};

/**
 * Génère un e-ticket PDF 1.4 valide prêt au téléchargement ou en pièce jointe email.
 */
export const generateTicketPdfBuffer = (ticketOrder) => {
  const snap = ticketOrder.ticketSnapshot || ticketOrder.ticket || {};
  const buyer = ticketOrder.buyer || {};
  const code = ticketOrder.ticketCode || 'TCK-ODUC';
  const ref =
    ticketOrder.sebpayTransactionId ||
    ticketOrder.paymentReference ||
    ticketOrder.ikeepayRef ||
    code;
  const opLabel =
    OPERATOR_NAMES[ticketOrder.mobileMoneyOperator] ||
    (ticketOrder.paymentMethod === 'sebpay' ? 'SEBPAY (Mobile Money)' : 'Mobile Money');

  const lines = [
    { text: 'ODUC BILLETTERIE OFFICIELLE', size: 11, bold: true, y: 765, x: 54 },
    { text: snap.concertTitle || 'Concert Oduc Live', size: 22, bold: true, y: 735, x: 54 },
    { text: snap.title || 'Billet Concert', size: 15, bold: true, y: 705, x: 54 },
    { text: `Categorie : ${snap.tier || 'Standard'}   |   Statut : PAYE`, size: 11, bold: true, y: 682, x: 54 },
    { text: `CODE D'ACCES : ${code}`, size: 16, bold: true, y: 635, x: 54 },
    { text: `Date et heure : ${snap.eventDate || 'A confirmer'}`, size: 11, bold: false, y: 590, x: 54 },
    { text: `Lieu : ${snap.venue || 'Voir details sur oduc'}`, size: 11, bold: false, y: 568, x: 54 },
    { text: '--- INFORMATIONS PARTICIPANT ---', size: 11, bold: true, y: 525, x: 54 },
    { text: `Nom complet : ${buyer.fullName || '-'}`, size: 11, bold: false, y: 500, x: 54 },
    { text: `Email : ${buyer.email || '-'}`, size: 11, bold: false, y: 478, x: 54 },
    { text: `Telephone : ${buyer.phone || '-'}`, size: 11, bold: false, y: 456, x: 54 },
    { text: '--- DETAILS DU PAIEMENT ---', size: 11, bold: true, y: 413, x: 54 },
    { text: `Nombre de places : ${ticketOrder.quantity || 1}`, size: 11, bold: false, y: 388, x: 54 },
    { text: `Montant paye : ${formatAmount(ticketOrder.total)}`, size: 12, bold: true, y: 366, x: 54 },
    { text: `Moyen de paiement : ${opLabel} (${ticketOrder.mobileMoneyPhone || buyer.phone || '-'})`, size: 10, bold: false, y: 344, x: 54 },
    { text: `Reference transaction : ${ref}`, size: 10, bold: false, y: 322, x: 54 },
    {
      text: "Presentez ce billet PDF et votre code d'acces a l'entree de l'evenement.",
      size: 10,
      bold: false,
      y: 260,
      x: 54,
    },
  ];

  const ops = [
    '0.05 0.45 0.44 rg',
    '42 618 511 40 re f',
    '0.95 0.99 0.98 rg',
    '42 548 511 1 re f',
    '0.85 0.90 0.89 RG',
    '42 290 511 495 re S',
  ];

  for (const item of lines) {
    const isCodeBanner = item.y === 635;
    ops.push('BT');
    ops.push(`${item.bold ? '/F2' : '/F1'} ${item.size} Tf`);
    ops.push(isCodeBanner ? '1 1 1 rg' : item.y >= 705 ? '0.06 0.25 0.24 rg' : '0.12 0.16 0.18 rg');
    ops.push(`1 0 0 1 ${item.x} ${item.y} Tm`);
    ops.push(`(${escapePdfLiteral(item.text)}) Tj`);
    ops.push('ET');
  }

  const streamContent = ops.join('\n');
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n',
    `6 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'latin1')} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += obj;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return Buffer.from(pdf, 'latin1');
};

const tryReadLocalUpload = async (pdfUrl = '') => {
  const idx = pdfUrl.indexOf('/uploads/');
  if (idx === -1) return null;
  const rel = decodeURIComponent(pdfUrl.slice(idx + '/uploads/'.length)).replace(/^\/+/, '');
  if (!rel || rel.includes('..')) return null;
  const fullPath = path.join(uploadsDir(), rel);
  try {
    const buf = await fs.readFile(fullPath);
    if (buf.subarray(0, 4).toString('ascii') === '%PDF') return buf;
  } catch {
    return null;
  }
  return null;
};

/**
 * Récupère le PDF uploadé par l'administrateur (disque ou URL Cloudinary),
 * ou génère un e-ticket PDF officiel en repli.
 */
export const resolveTicketPdfBuffer = async (ticketOrder) => {
  const pdfUrl = String(
    ticketOrder.ticketSnapshot?.pdfUrl || ticketOrder.ticket?.pdfUrl || ''
  ).trim();
  const filename = `billet-${ticketOrder.ticketCode || 'oduc'}.pdf`;

  if (pdfUrl) {
    const localBuf = await tryReadLocalUpload(pdfUrl);
    if (localBuf) {
      return { buffer: localBuf, filename, source: 'admin-local' };
    }

    if (/^https?:\/\//i.test(pdfUrl)) {
      try {
        const response = await fetch(pdfUrl, { method: 'GET' });
        if (response.ok) {
          const arr = await response.arrayBuffer();
          const buf = Buffer.from(arr);
          if (buf.subarray(0, 4).toString('ascii') === '%PDF') {
            return { buffer: buf, filename, source: 'admin-remote' };
          }
        }
      } catch {
        // Repli sur le PDF généré ci-dessous
      }
    }
  }

  return {
    buffer: generateTicketPdfBuffer(ticketOrder),
    filename,
    source: 'generated',
  };
};
