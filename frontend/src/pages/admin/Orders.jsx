import { useCallback, useEffect, useState } from 'react';
import { ShoppingCart, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import {
  formatDateTime,
  formatPrice,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
} from '@/lib/utils';

const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

export default function AdminOrders() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('');
  const [query, setQuery] = useState('');
  const [updating, setUpdating] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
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
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (order, status) => {
    setUpdating(order._id);
    try {
      await api.put(`/orders/${order._id}/status`, { status });
      toast.success('Statut mis à jour');
      load();
    } catch (err) {
      toast.error('Mise à jour impossible', err.message);
    } finally {
      setUpdating(null);
    }
  };

  const filtered = orders.filter((o) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.customer.fullName.toLowerCase().includes(q) ||
      o.customer.phone.includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black">Commandes</h1>
        <p className="text-sm text-muted-foreground">Suivez et gérez les commandes clients.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant={filter === '' ? 'default' : 'outline'} size="sm" onClick={() => setFilter('')}>
          Toutes
        </Button>
        {STATUSES.map((s) => (
          <Button key={s} variant={filter === s ? 'default' : 'outline'} size="sm" onClick={() => setFilter(s)}>
            {ORDER_STATUS_META[s].label}
          </Button>
        ))}
      </div>

      <Input
        placeholder="Rechercher par n° de commande, nom ou téléphone..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="max-w-md"
      />

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-destructive">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-muted/40 p-12 text-center">
          <ShoppingCart className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-semibold">Aucune commande</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const statusMeta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
            const payMeta = PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.pending;
            return (
              <div key={order._id} className="rounded-2xl border border-border bg-background p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-bold">{order.orderNumber}</p>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{formatDateTime(order.createdAt)}</p>
                    <p className="mt-1 text-sm">
                      <span className="font-semibold">{order.customer.fullName}</span> · {order.customer.phone} ·{' '}
                      {order.customer.address}
                      {order.customer.city ? `, ${order.customer.city}` : ''}
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {order.customer.email}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-extrabold text-primary">{formatPrice(order.total)}</p>
                    <p className="text-xs text-muted-foreground">
                      {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                    </p>
                    <Badge variant={payMeta.variant} className="mt-1">{payMeta.label}</Badge>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                  {order.items.map((item) => (
                    <div key={item.product} className="flex items-center gap-2 rounded-lg bg-muted px-2 py-1 text-xs">
                      {item.image && (
                        <img src={item.image} alt="" className="h-6 w-6 rounded object-cover" />
                      )}
                      {item.name} × {item.quantity} — {formatPrice(item.price * item.quantity)}
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Statut :
                  </span>
                  {STATUSES.map((s) => (
                    <Button
                      key={s}
                      size="sm"
                      variant={order.status === s ? 'default' : 'outline'}
                      disabled={updating === order._id}
                      onClick={() => updateStatus(order, s)}
                    >
                      {updating === order._id && order.status !== s && (
                        <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                      )}
                      {ORDER_STATUS_META[s].label}
                    </Button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}