import api from '@/lib/api';

/**
 * Télécharge immédiatement le billet PDF officiel depuis l'API authentifiée.
 */
export async function downloadTicketPdf(ticketOrderId, ticketCode = '') {
  const res = await api.get(`/tickets/orders/${ticketOrderId}/pdf`, {
    responseType: 'blob',
  });
  const blob = new Blob([res.data], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `billet-${ticketCode || ticketOrderId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => window.URL.revokeObjectURL(url), 1500);
}
