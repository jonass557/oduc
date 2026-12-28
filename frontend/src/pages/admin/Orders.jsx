import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingCart,
  Search,
  X,
  Check,
  Ban,
  Loader2,
  RefreshCw,
  Phone,
  MapPin,
  Mail,
  Ticket as TicketIcon,
  User,
  Smartphone,
  Trash2,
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
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
} from '@/lib/utils';
import { assetUrl } from '@/lib/assetUrl';

/** Progression logique d'une commande (hors annulation). */
const FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
const FILTERS = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

export default function AdminOrders() {
  const toast = useToast();
  const confirm = useConfirm();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('');
  const [query, setQuery] = useState('');
  const [updating, setUpdating] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filter) params.set('status', filter);
      const res = await api.get(`/orders?${params.toString()}`);
      setOrders(res.data.data.orders);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (order, status, paymentStatus) => {
    setUpdating(order._id);
    try {
      const payload = {};
      if (status) payload.status = status;
      if (paymentStatus) payload.paymentStatus = paymentStatus;
      await api.put(`/orders/${order._id}/status`, payload);
      toast.success(
        'Commande mise à jour',
        `${order.orderNumber} · ${
          status ? ORDER_STATUS_META[status]?.label ?? status : PAYMENT_STATUS_META[paymentStatus]?.label
        }`
      );
      load(true);
    } catch (err) {
      toast.error('Mise à jour impossible', err.message);
    } finally {
      setUpdating(null);
    }
  };

  const handleDelete = async (order) => {
    try {
      await api.delete(`/orders/${order._id}`);
      setOrders((prev) => prev.filter((o) => o._id !== order._id));
      toast.success('Ordre supprimé', order.orderNumber);
    } catch (err) {
      toast.error('Suppression impossible', err.message);
    }
  };

  const handleDeleteAll = async () => {
    setDeletingAll(true);
    try {
      const res = await api.delete('/orders');
      const count = res.data.data?.deletedCount ?? orders.length;
      setOrders([]);
      toast.success('Tous les ordres supprimés', `${count} ordre(s) produit supprimé(s)`);
    } catch (err) {
      toast.error('Suppression impossible', err.message);
    } finally {
      setDeletingAll(false);
    }
  };

  const filtered = useMemo(() => {
    if (!query.trim()) return orders;
    const q = query.trim().toLowerCase();
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        (o.sebpayTransactionId || o.sebpaySessionId || '').toLowerCase().includes(q) ||
        o.customer.fullName.toLowerCase().includes(q) ||
        (o.customer.email || '').toLowerCase().includes(q) ||
        (o.customer.phone || '').includes(q)
    );
  }, [orders, query]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={ShoppingCart}
        title="Gestion des ordres — Produits"
        description="Suivez, filtrez et gérez les commandes produits de la boutique et leurs paiements."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/admin/ticket-orders">
                <TicketIcon className="h-4 w-4" /> Ordres Billets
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
                    title: 'Supprimer tous les ordres produits ?',
                    description: `Cette action supprimera définitivement les ${orders.length} ordre(s) produit(s) actuellement présents dans le dashboard.`,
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

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter('')}
          className={cn(
            'rounded-full border px-4 py-1.5 text-xs font-semibold transition-all duration-300',
            filter === ''
              ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
              : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-primary'
          )}
        >
          Toutes
        </button>

        {FILTERS.map((s) => {
          const meta = ORDER_STATUS_META[s];
          const active = filter === s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={cn(
                'rounded-full border px-4 py-1.5 text-xs font-semibold transition-all duration-300',
                active
                  ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
                  : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-primary'
              )}
            >
              {meta?.label ?? s}
            </button>
          );
        })}
      </div>

      <div className="relative w-full max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="N° de commande, nom ou téléphone…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-10 pr-10"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Effacer la recherche"
            className="absolute right-3 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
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
          icon={ShoppingCart}
          title={query || filter ? 'Aucune commande correspondante' : 'Aucune commande'}
          description={
            query || filter
              ? 'Essayez un autre filtre ou réinitialisez la recherche.'
              : 'Les nouvelles commandes des clients apparaîtront ici.'
          }
          action={
            query || filter ? (
              <Button
                variant="outline"
                onClick={() => {
                  setQuery('');
                  setFilter('');
                }}
              >
                Réinitialiser les filtres
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((order, index) => {
            const statusMeta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
            const payMeta = PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.pending;
            const currentIndex = FLOW.indexOf(order.status);
            const busy = updating === order._id;

            return (
              <Reveal
                key={order._id}
                delay={Math.min(index, 6) * 50}
                className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft transition-shadow duration-300 hover:shadow-brand"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 p-5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold tracking-tight">{order.orderNumber}</p>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDateTime(order.createdAt)}
                    </p>

                    <div className="mt-3 space-y-1.5 text-sm">
                      <p className="font-semibold">{order.customer.fullName}</p>
                      <p className="flex items-center gap-2 text-muted-foreground">
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        {order.customer.phone}
                      </p>
                      <p className="flex items-center gap-2 text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        {order.customer.address}
                        {order.customer.city ? `, ${order.customer.city}` : ''}
                      </p>
                      {order.customer.email ? (
                        <p className="flex items-center gap-2 text-muted-foreground">
                          <Mail className="h-3.5 w-3.5 shrink-0" />
                          {order.customer.email}
                        </p>
                      ) : null}
                      {order.mtnPhone ? (
                        <p className="flex items-center gap-2 text-muted-foreground">
                          <Smartphone className="h-3.5 w-3.5 shrink-0" />
                          N° paiement : {order.mtnPhone}
                        </p>
                      ) : null}
                      {order.sebpayTransactionId || order.sebpaySessionId ? (
                        <p className="font-mono text-xs text-muted-foreground">
                          Réf SEBPAY : {order.sebpayTransactionId || order.sebpaySessionId}
                        </p>
                      ) : null}
                      {order.user ? (
                        <p className="flex items-center gap-2 text-xs text-primary">
                          <User className="h-3.5 w-3.5 shrink-0" />
                          Compte : {order.user.firstName} {order.user.lastName} ({order.user.email})
                        </p>
                      ) : null}
                      {order.customer.notes ? (
                        <p className="rounded-lg bg-muted/50 px-2.5 py-1.5 text-xs text-muted-foreground">
                          Note : {order.customer.notes}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 text-right">
                    <div>
                      <p className="text-2xl font-black text-primary">{formatPrice(order.total)}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}
                      </p>
                      <Badge variant={payMeta.variant} className="mt-2">
                        {payMeta.label}
                      </Badge>
                    </div>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() =>
                        confirm.request({
                          title: 'Supprimer cet ordre ?',
                          description: `La commande ${order.orderNumber} sera définitivement supprimée.`,
                          confirmLabel: 'Supprimer',
                          onConfirm: () => handleDelete(order),
                        })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Supprimer
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-border/70 bg-muted/20 px-5 py-3">
                  {order.items.map((item) => (
                    <div
                      key={item.product}
                      className="flex items-center gap-2 rounded-xl border border-border/70 bg-background px-2.5 py-1.5 text-xs shadow-sm"
                    >
                      {item.image ? (
                        <img
                          src={assetUrl(item.image)}
                          alt=""
                          className="h-6 w-6 shrink-0 rounded-md object-cover"
                        />
                      ) : null}
                      <span className="font-medium">{item.name}</span>
                      <span className="text-muted-foreground">× {item.quantity}</span>
                      <span className="font-semibold text-primary">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-border/70 px-5 py-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Suivi de la commande
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {FLOW.map((s, i) => {
                      const isCurrent = order.status === s;
                      const isDone = currentIndex > i;
                      const meta = ORDER_STATUS_META[s];

                      return (
                        <button
                          key={s}
                          type="button"
                          disabled={busy || isCurrent}
                          onClick={() => updateStatus(order, s)}
                          className={cn(
                            'flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-300',
                            isCurrent
                              ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
                              : isDone
                                ? 'border-primary/30 bg-primary/10 text-primary hover:border-primary/60'
                                : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-primary',
                            busy && 'cursor-wait opacity-60'
                          )}
                        >
                          {busy && !isCurrent ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : isDone ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <span className="grid h-4 w-4 place-items-center rounded-full border border-current text-[9px] font-bold">
                              {i + 1}
                            </span>
                          )}
                          {meta?.label ?? s}
                        </button>
                      );
                    })}

                    <span className="mx-1 hidden h-4 w-px bg-border sm:block" />

                    <button
                      type="button"
                      disabled={busy || order.status === 'cancelled'}
                      onClick={() => updateStatus(order, 'cancelled')}
                      className={cn(
                        'flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-300',
                        order.status === 'cancelled'
                          ? 'border-transparent bg-destructive text-destructive-foreground'
                          : 'border-destructive/30 bg-destructive/5 text-destructive hover:border-destructive/60 hover:bg-destructive/10',
                        busy && 'cursor-wait opacity-60'
                      )}
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Annuler
                    </button>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
                    <span className="text-xs font-semibold text-muted-foreground">
                      Statut du paiement :
                    </span>
                    {Object.entries(PAYMENT_STATUS_META).map(([pKey, pMeta]) => (
                      <button
                        key={pKey}
                        type="button"
                        disabled={busy || order.paymentStatus === pKey}
                        onClick={() => updateStatus(order, undefined, pKey)}
                        className={cn(
                          'rounded-full border px-3 py-1 text-xs font-semibold transition',
                          order.paymentStatus === pKey
                            ? 'border-primary bg-primary text-white'
                            : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-primary'
                        )}
                      >
                        {pMeta.label}
                      </button>
                    ))}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      )}

      <ConfirmDialog {...confirm.dialogProps} />
    </div>
  );
}
