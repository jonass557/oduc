import fs from 'node:fs/promises';
import path from 'node:path';
import Ticket from '../models/Ticket.model.js';
import { ApiError } from '../utils/ApiError.js';
import { uploadsDir } from './image.service.js';

const hasPdfSignature = (buf) => {
  if (!Buffer.isBuffer(buf) || buf.length < 4) return false;
  const headerSlice = buf.subarray(0, Math.min(buf.length, 1024));
  return headerSlice.indexOf('%PDF') !== -1;
};

const sanitizePdfFilename = (rawName = '', fallbackCode = 'oduc') => {
  const base = String(rawName || '')
    .trim()
    .replace(/[\\/:*?"<>|\r\n]+/g, '_')
    .replace(/\s+/g, '_');
  if (!base) return `billet-${fallbackCode}.pdf`;
  return base.toLowerCase().endsWith('.pdf') ? base : `${base}.pdf`;
};

const tryReadLocalUpload = async (pdfUrl = '') => {
  const idx = pdfUrl.indexOf('/uploads/');
  if (idx === -1) return null;
  const rel = decodeURIComponent(pdfUrl.slice(idx + '/uploads/'.length)).replace(/^\/+/, '');
  if (!rel || rel.includes('..')) return null;
  const fullPath = path.join(uploadsDir(), rel);
  try {
    const buf = await fs.readFile(fullPath);
    if (hasPdfSignature(buf)) return buf;
  } catch {
    return null;
  }
  return null;
};

/**
 * Récupère UNIQUEMENT le billet PDF officiel uploadé par l'administrateur
 * dans la section Billetterie (disque local ou URL Cloudinary).
 * Ne génère plus de PDF artificiel de secours.
 */
export const resolveTicketPdfBuffer = async (ticketOrder) => {
  let liveTicket =
    ticketOrder?.ticket && typeof ticketOrder.ticket === 'object' && 'pdfUrl' in ticketOrder.ticket
      ? ticketOrder.ticket
      : null;

  if (!liveTicket && ticketOrder?.ticket) {
    liveTicket = await Ticket.findById(ticketOrder.ticket)
      .select('pdfUrl pdfName title')
      .lean()
      .catch(() => null);
  }

  const pdfUrl = String(liveTicket?.pdfUrl || ticketOrder?.ticketSnapshot?.pdfUrl || '').trim();
  const pdfName = String(liveTicket?.pdfName || ticketOrder?.ticketSnapshot?.pdfName || '').trim();
  const filename = sanitizePdfFilename(pdfName, ticketOrder?.ticketCode || 'oduc');

  if (!pdfUrl) {
    throw new ApiError(
      404,
      "Aucun billet PDF officiel n'a été uploadé pour ce ticket. Veuillez contacter l'administrateur."
    );
  }

  const localBuf = await tryReadLocalUpload(pdfUrl);
  if (localBuf) {
    return { buffer: localBuf, filename, source: 'admin-local' };
  }

  if (/^https?:\/\//i.test(pdfUrl)) {
    let response;
    try {
      response = await fetch(pdfUrl, {
        method: 'GET',
        redirect: 'follow',
        headers: { Accept: 'application/pdf,*/*' },
      });
    } catch {
      throw new ApiError(
        502,
        'Impossible de télécharger le billet PDF officiel depuis le serveur de fichiers.'
      );
    }

    if (!response.ok) {
      throw new ApiError(
        502,
        `Le billet PDF officiel est temporairement inaccessible (HTTP ${response.status}).`
      );
    }

    const arr = await response.arrayBuffer();
    const buf = Buffer.from(arr);
    if (!hasPdfSignature(buf)) {
      throw new ApiError(
        400,
        'Le fichier uploadé dans la section billets officiels n’est pas un fichier PDF valide.'
      );
    }

    return { buffer: buf, filename, source: 'admin-remote' };
  }

  throw new ApiError(
    400,
    'Le lien du billet PDF officiel configuré pour ce ticket est invalide.'
  );
};
