import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket as TicketIcon,
  Search,
  X,
  RefreshCw,
  User,
  Mail,
  Phone,
  Smartphone,
  Calendar,
  MapPin,
  Eye,
  Trash2,
  ShoppingCart,
  CreditCard,
  Loader2,
} from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import EmptyState from '@/components/admin/EmptyState';
import ErrorState from '@/components/admin/ErrorState';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import Reveal from '@/components/Reveal';
import useConfirm from '@/hooks/useConfirm';
import {
  cn,
  formatDateTime,
  formatPrice,
  MOBILE_MONEY_OPERATORS,
  TICKET_PAYMENT_STATUS_META,
} from '@/lib/utils';
import { assetUrl } from '@/lib/assetUrl';

const OPERATOR_LABELS = Object.fromEntries(MOBILE_MONEY_OPERATORS.map((o) => [o.id, o.label]));
const STATUS_FILTERS = ['paid', 'pending', 'failed', 'cancelled'];

export default function AdminTicketOrders() {
  const toast = useToast();
  const confirm = useConfirm();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [query, setQuery] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/tickets/orders/all?${params.toString()}`);
      setOrders(res.data.data.ticketOrders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!query.trim()) return orders;
    const q = query.trim().toLowerCase();
    return orders.filter(
      (o) =>
        (o.ticketCode || '').toLowerCase().includes(q) ||
        (o.sebpayTransactionId || o.sebpaySessionId || '').toLowerCase().includes(q) ||
        (o.paymentReference || '').toLowerCase().includes(q) ||
        (o.buyer?.fullName || '').toLowerCase().includes(q) ||
        (o.buyer?.email || '').toLowerCase().includes(q) ||
        (o.buyer?.phone || '').toLowerCase().includes(q) ||
        (o.mobileMoneyPhone || '').toLowerCase().includes(q) ||
        (o.user?.email || '').toLowerCase().includes(q) ||
        `${o.user?.firstName || ''} ${o.user?.lastName || ''}`.toLowerCase().includes(q) ||
        (o.ticketSnapshot?.title || '').toLowerCase().includes(q)
    );
  }, [orders, query]);

  const stats = useMemo(() => {
    const paid = orders.filter((o) => o.paymentStatus === 'paid');
    return {
      totalOrders: orders.length,
      paidOrders: paid.length,
      totalSeats: paid.reduce((s, o) => s + (o.quantity || 0), 0),
      totalRevenue: paid.reduce((s, o) => s + (o.total || 0), 0),
    };
  }, [orders]);

  const handleUpdateStatus = async (order, paymentStatus) => {
    setUpdatingId(order._id);
    try {
      const res = await api.put(`/tickets/orders/${order._id}/status`, { paymentStatus });
      const updated = res.data.data.ticketOrder;
      setOrders((prev) => prev.map((o) => (o._id === order._id ? updated : o)));
      if (selectedOrder?._id === order._id) setSelectedOrder(updated);
      toast.success('Statut mis à jour', `${order.ticketCode} · ${TICKET_PAYMENT_STATUS_META[paymentStatus]?.label}`);
    } catch (err) {
      toast.error('Mise à jour impossible', err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (order) => {
    try {
      await api.delete(`/tickets/orders/${order._id}`);
      setOrders((prev) => prev.filter((o) => o._id !== order._id));
      if (selectedOrder?._id === order._id) setSelectedOrder(null);
      toast.success('Ordre supprimé', order.ticketCode);
    } catch (err) {
      toast.error('Suppression impossible', err.message);
    }
  };

  const handleDeleteAll = async () => {
    setDeletingAll(true);
    try {
      const res = await api.delete('/tickets/orders/all');
      const count = res.data.data?.deletedCount ?? orders.length;
      setOrders([]);
      setSelectedOrder(null);
      toast.success('Tous les ordres supprimés', `${count} ordre(s) billet supprimé(s)`);
    } catch (err) {
      toast.error('Suppression impossible', err.message);
    } finally {
      setDeletingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={TicketIcon}
        title="Gestion des ordres — Billets"
        description="Consultez toutes les informations des utilisateurs ayant payé leurs billets (SEBPAY / Mobile Money)."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/admin/orders">
                <ShoppingCart className="h-4 w-4" /> Ordres Produits
              </Link>
            </Button>
            <Button variant="outline" onClick={() => load(true)} disabled={refreshing}>
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
              Actualiser
            </Button>
            {orders.length > 0 ? (
              <Button
                variant="destructive"
                disabled={deletingAll}
                onClick={() =>
                  confirm.request({
                    title: 'Supprimer tous les ordres billets ?',
                    description: `Cette action supprimera définitivement les ${orders.length} ordre(s) billet(s) actuellement présents dans le dashboard.`,
                    confirmLabel: 'Tout supprimer',
                    onConfirm: handleDeleteAll,
                  })
                }
              >
                {deletingAll ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Supprimer tous les ordres
              </Button>
            ) : null}
          </div>
        }
      />

      {/* Indicateurs billetterie */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-soft">
          <p className="text-xs text-muted-foreground">Total ordres billets</p>
          <p className="mt-1 text-2xl font-black">{stats.totalOrders}</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-soft">
          <p className="text-xs text-muted-foreground">Paiements confirmés</p>
          <p className="mt-1 text-2xl font-black text-emerald-600">{stats.paidOrders}</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-soft">
          <p className="text-xs text-muted-foreground">Places vendues</p>
          <p className="mt-1 text-2xl font-black">{stats.totalSeats}</p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-soft">
          <p className="text-xs text-muted-foreground">Recettes billets</p>
          <p className="mt-1 text-2xl font-black text-primary">{formatPrice(stats.totalRevenue)}</p>
        </div>
      </div>

      {/* Filtres */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('')}
            className={cn(
              'rounded-full border px-4 py-1.5 text-xs font-semibold transition-all',
              statusFilter === ''
                ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
                : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-primary'
            )}
          >
            Tous
          </button>
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={cn(
                'rounded-full border px-4 py-1.5 text-xs font-semibold transition-all',
                statusFilter === s
                  ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
                  : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-primary'
              )}
            >
              {TICKET_PAYMENT_STATUS_META[s]?.label || s}
            </button>
          ))}
        </div>

        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Code billet, nom, email, tél, référence…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10 pr-10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Effacer"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState title="Chargement impossible" message={error} onRetry={() => load()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={TicketIcon}
          title="Aucun ordre de billet"
          description="Les achats de billets effectués par les utilisateurs apparaîtront ici avec leurs informations complètes."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((order, index) => {
            const statusMeta =
              TICKET_PAYMENT_STATUS_META[order.paymentStatus] || TICKET_PAYMENT_STATUS_META.pending;
            const busy = updatingId === order._id;
            const linkedUser = order.user;
            const img = order.ticketSnapshot?.image || order.ticket?.image;

            return (
              <Reveal
                key={order._id}
                delay={Math.min(index, 6) * 45}
                className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft transition-shadow hover:shadow-brand"
              >
                <div className="grid gap-5 p-5 lg:grid-cols-[1.3fr_1fr_auto]">
                  {/* Billet & Acheteur */}
                  <div className="flex items-start gap-4">
                    <div className="grid h-20 w-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-muted">
                      {img ? (
                        <img
                          src={assetUrl(img)}
                          alt={order.ticketSnapshot?.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <TicketIcon className="h-7 w-7 text-primary" />
                      )}
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-black text-primary">
                          {order.ticketCode}
                        </span>
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        <Badge variant="mint">{order.ticketSnapshot?.tier || 'Standard'}</Badge>
                      </div>

                      <h3 className="text-base font-extrabold leading-tight">
                        {order.ticketSnapshot?.title} × {order.quantity}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {order.ticketSnapshot?.concertTitle || 'Concert'} ·{' '}
                        {formatDateTime(order.createdAt)}
                      </p>

                      {(order.ticketSnapshot?.eventDate || order.ticketSnapshot?.venue) && (
                        <p className="text-xs text-muted-foreground">
                          {order.ticketSnapshot?.eventDate ? `${order.ticketSnapshot.eventDate} · ` : ''}
                          {order.ticketSnapshot?.venue || ''}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Informations complètes de l'utilisateur ayant payé */}
                  <div className="space-y-1.5 rounded-xl border border-border/60 bg-muted/30 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold uppercase tracking-wider text-muted-foreground">
                        Payeur / Utilisateur
                      </span>
                      <Badge variant={linkedUser ? 'info' : 'secondary'}>
                        {linkedUser ? 'Compte inscrit' : 'Invité'}
                      </Badge>
                    </div>

                    <p className="flex items-center gap-1.5 font-semibold text-foreground">
                      <User className="h-3.5 w-3.5 shrink-0 text-primary" />
                      {order.buyer?.fullName}
                    </p>
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-primary" />
                      {order.buyer?.email}
                    </p>
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-primary" />
                      Tél acheteur : <strong>{order.buyer?.phone}</strong>
                    </p>
                    <p className="flex items-center gap-1.5 text-muted-foreground">
                      <Smartphone className="h-3.5 w-3.5 shrink-0 text-primary" />
                      Paiement :{' '}
                      <strong>
                        {order.paymentMethod === 'sebpay'
                          ? 'SEBPAY'
                          : OPERATOR_LABELS[order.mobileMoneyOperator] || order.mobileMoneyOperator}
                      </strong>
                      {order.mobileMoneyPhone ? ` (${order.mobileMoneyPhone})` : ''}
                    </p>
                    {linkedUser ? (
                      <p className="border-t border-border/60 pt-1.5 text-[11px] text-muted-foreground">
                        Compte : {linkedUser.firstName} {linkedUser.lastName} ({linkedUser.email}
                        {linkedUser.phone ? ` · ${linkedUser.phone}` : ''})
                      </p>
                    ) : null}
                  </div>

                  {/* Montant & Actions */}
                  <div className="flex flex-col items-end justify-between gap-3">
                    <div className="text-right">
                      <p className="text-2xl font-black text-primary">{formatPrice(order.total)}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {order.quantity} × {formatPrice(order.unitPrice)}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                        Réf :{' '}
                        {order.sebpayTransactionId ||
                          order.sebpaySessionId ||
                          order.paymentReference ||
                          'En attente'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedOrder(order)}
                      >
                        <Eye className="h-3.5 w-3.5" /> Détails
                      </Button>
                      <Button
                        size="icon"
                        variant="destructive"
                        className="h-8 w-8"
                        aria-label="Supprimer"
                        onClick={() =>
                          confirm.request({
                            title: 'Supprimer cet ordre ?',
                            description: `L’ordre ${order.ticketCode} sera définitivement supprimé.`,
                            confirmLabel: 'Supprimer',
                            onConfirm: () => handleDelete(order),
                          })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/20 px-5 py-3">
                  <span className="text-xs font-semibold text-muted-foreground">
                    Statut du paiement :
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {STATUS_FILTERS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        disabled={busy || order.paymentStatus === s}
                        onClick={() => handleUpdateStatus(order, s)}
                        className={cn(
                          'rounded-full border px-3 py-1 text-xs font-semibold transition',
                          order.paymentStatus === s
                            ? 'border-primary bg-primary text-white shadow-sm'
                            : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-primary'
                        )}
                      >
                        {TICKET_PAYMENT_STATUS_META[s]?.label}
                      </button>
                    ))}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      )}

      {/* Modal fiche complète utilisateur + paiement */}
      {selectedOrder ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSelectedOrder(null)}
          />
          <div className="animate-scale-in relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-border bg-card p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedOrder(null)}
              className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="pr-8">
              <span className="font-mono text-sm font-black text-primary">
                {selectedOrder.ticketCode}
              </span>
              <h2 className="mt-1 text-xl font-black">{selectedOrder.ticketSnapshot?.title}</h2>
              <p className="text-xs text-muted-foreground">
                Acheté le {formatDateTime(selectedOrder.createdAt)}
              </p>
            </div>

            <div className="mt-5 space-y-4 text-sm">
              <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Informations acheteur (formulaire)
                </p>
                <div className="mt-2 space-y-1.5">
                  <p><strong>Nom complet :</strong> {selectedOrder.buyer?.fullName}</p>
                  <p><strong>Email :</strong> {selectedOrder.buyer?.email}</p>
                  <p><strong>Téléphone :</strong> {selectedOrder.buyer?.phone}</p>
                </div>
              </div>

              {selectedOrder.user ? (
                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">
                    Compte utilisateur connecté
                  </p>
                  <div className="mt-2 space-y-1.5">
                    <p>
                      <strong>Nom :</strong> {selectedOrder.user.firstName}{' '}
                      {selectedOrder.user.lastName}
                    </p>
                    <p><strong>Email compte :</strong> {selectedOrder.user.email}</p>
                    <p>
                      <strong>Téléphone compte :</strong>{' '}
                      {selectedOrder.user.phone || 'Non renseigné'}
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <CreditCard className="h-3.5 w-3.5 text-primary" /> Détails transaction
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:text-sm">
                  <p>
                    <strong>Méthode :</strong>{' '}
                    {selectedOrder.paymentMethod === 'sebpay'
                      ? 'SEBPAY'
                      : 'Mobile Money'}
                  </p>
                  <p>
                    <strong>Opérateur :</strong>{' '}
                    {OPERATOR_LABELS[selectedOrder.mobileMoneyOperator] ||
                      selectedOrder.mobileMoneyOperator ||
                      '—'}
                  </p>
                  <p>
                    <strong>N° paiement :</strong> {selectedOrder.mobileMoneyPhone || '—'}
                  </p>
                  <p>
                    <strong>Réf paiement :</strong>{' '}
                    <span className="font-mono">
                      {selectedOrder.sebpayTransactionId ||
                        selectedOrder.sebpaySessionId ||
                        selectedOrder.paymentReference ||
                        '—'}
                    </span>
                  </p>
                  <p>
                    <strong>Quantité :</strong> {selectedOrder.quantity}
                  </p>
                  <p>
                    <strong>Total :</strong>{' '}
                    <span className="font-black text-primary">
                      {formatPrice(selectedOrder.total)}
                    </span>
                  </p>
                </div>
              </div>

              {(selectedOrder.ticketSnapshot?.eventDate || selectedOrder.ticketSnapshot?.venue) && (
                <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                  {selectedOrder.ticketSnapshot?.eventDate ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      {selectedOrder.ticketSnapshot.eventDate}
                    </span>
                  ) : null}
                  {selectedOrder.ticketSnapshot?.venue ? (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      {selectedOrder.ticketSnapshot.venue}
                    </span>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog {...confirm.dialogProps} />
    </div>
  );
}
