import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const formatPrice = (value) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'XOF', maximumFractionDigits: 0 }).format(value || 0);

export const formatDate = (value) =>
  new Date(value).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });

export const formatDateTime = (value) =>
  new Date(value).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const ORDER_STATUS_META = {
  pending: { label: 'En attente', variant: 'warning' },
  confirmed: { label: 'Confirmée', variant: 'info' },
  processing: { label: 'En préparation', variant: 'info' },
  shipped: { label: 'Expédiée', variant: 'default' },
  delivered: { label: 'Livrée', variant: 'success' },
  cancelled: { label: 'Annulée', variant: 'destructive' },
};

export const PAYMENT_METHOD_LABELS = {
  sebpay: 'SEBPAY (Mobile Money)',
  online: 'Paiement Mobile Money sécurisé',
  mobile_money: 'Mobile Money',
  cash_on_delivery: 'Paiement à la livraison',
};

export const isTicketLikeItem = (item) => {
  if (!item) return false;
  if (item.type === 'ticket') return true;
  const text = `${item.name || ''} ${item.title || ''} ${item.category?.name || ''} ${item.categoryName || ''}`;
  return /\b(tickets?|billets?|billetterie|pass\s+(concert|vip|vvip|standard|early))\b/i.test(text);
};

export const PAYMENT_STATUS_META = {
  pending: { label: 'En attente', variant: 'warning' },
  paid: { label: 'Payé', variant: 'success' },
  failed: { label: 'Échoué', variant: 'destructive' },
  refunded: { label: 'Remboursé', variant: 'secondary' },
};

export const MOBILE_MONEY_OPERATORS = [
  { id: 'mtn', label: 'MTN MoMo', accent: 'from-amber-400 to-amber-500 text-amber-950' },
  { id: 'orange', label: 'Orange Money', accent: 'from-orange-500 to-orange-600 text-white' },
  { id: 'moov', label: 'Moov Money', accent: 'from-sky-500 to-blue-600 text-white' },
  { id: 'wave', label: 'Wave', accent: 'from-cyan-400 to-sky-500 text-sky-950' },
  { id: 'sebpay', label: 'SEBPAY', accent: 'from-orange-500 to-amber-500 text-white' },
];

export const TICKET_PAYMENT_STATUS_META = {
  paid: { label: 'Payé', variant: 'success' },
  pending: { label: 'En attente', variant: 'warning' },
  failed: { label: 'Échoué', variant: 'destructive' },
  cancelled: { label: 'Annulé', variant: 'secondary' },
};