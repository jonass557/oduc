import api from '@/lib/api';

const extractFilename = (disposition = '', fallback = 'billet.pdf') => {
  const match = String(disposition || '').match(/filename="?([^";\r\n]+)"?/i);
  if (match && match[1]) return match[1].trim();
  return fallback;
};

const triggerPdfDownload = (blobData, filename) => {
  const blob = new Blob([blobData], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => window.URL.revokeObjectURL(url), 1500);
};

/**
 * Télécharge uniquement le billet PDF officiel uploadé pour un TicketOrder.
 */
export async function downloadTicketPdf(ticketOrderId, ticketCode = '') {
  const res = await api.get(`/tickets/orders/${ticketOrderId}/pdf`, {
    responseType: 'blob',
  });
  const filename = extractFilename(
    res.headers?.['content-disposition'],
    `billet-${ticketCode || ticketOrderId}.pdf`
  );
  triggerPdfDownload(res.data, filename);
}

/**
 * Télécharge le billet PDF officiel pour une commande boutique contenant un billet.
 */
export async function downloadOrderTicketPdf(orderId, orderNumber = '') {
  const res = await api.get(`/orders/${orderId}/ticket-pdf`, {
    responseType: 'blob',
  });
  const filename = extractFilename(
    res.headers?.['content-disposition'],
    `billet-${orderNumber || orderId}.pdf`
  );
  triggerPdfDownload(res.data, filename);
}
