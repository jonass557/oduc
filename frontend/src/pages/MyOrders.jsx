import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Loader2, ShoppingBag, Truck, CheckCircle2, CreditCard, Smartphone } from 'lucide-react';
import api from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import Reveal from '@/components/Reveal';
import IkeepayCheckoutOverlay from '@/components/IkeepayCheckoutOverlay';
import { useToast } from '@/components/ui/toast';
import { formatDateTime, formatPrice, ORDER_STATUS_META, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_META } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { assetUrl } from '@/lib/assetUrl';

const FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export default function MyOrdersPage() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ikeepayConfig, setIkeepayConfig] = useState({ enabled: false, publicKey: '', currency: 'XOF' });
  const [sebpayConfig, setSebpayConfig] = useState({ enabled: false, configured: false, currency: 'XOF' });
  const [payingOrder, setPayingOrder] = useState(null);
  const [payingSebpayId, setPayingSebpayId] = useState(null);
  const [ikeepayOpen, setIkeepayOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, payRes] = await Promise.all([
        api.get('/orders/mine'),
        api.get('/payments/config').catch(() => ({ data: { data: { ikeepay: {}, sebpay: {} } } })),
      ]);
      setOrders(res.data.data.orders);
      setIkeepayConfig(payRes.data.data?.ikeepay || {});
      setSebpayConfig(payRes.data.data?.sebpay || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const handlePaySebpay = async (orderNumber) => {
    setPayingSebpayId(orderNumber);
    try {
      const res = await api.post('/payments/sebpay/session', {
        orderId: orderNumber,
        origin: window.location.origin,
      });
      const checkoutUrl = res.data.data?.checkoutUrl;
      if (!checkoutUrl) {
        throw new Error('URL de paiement SEBPAY introuvable.');
      }
      window.location.href = checkoutUrl;
    } catch (err) {
      toast.error('Erreur SEBPAY', err.message);
      setPayingSebpayId(null);
    }
  };

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="container py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Mes commandes</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Suivez l’état de vos commandes Oduc en temps réel.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to="/boutique">
            <ShoppingBag className="mr-2 h-4 w-4" /> Continuer mes achats
          </Link>
        </Button>
      </div>

      {loading ? (
        <div className="mt-8 space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-44 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-12 text-center">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" onClick={load}>
            <Loader2 className="mr-2 h-4 w-4" /> Réessayer
          </Button>
        </div>
      ) : orders.length === 0 ? (
        <Reveal className="mx-auto mt-10 max-w-md rounded-3xl border border-border/70 bg-card p-12 text-center shadow-soft">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Package className="h-8 w-8" />
          </span>
          <p className="mt-6 text-lg font-bold">Aucune commande pour le moment</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Vos futures commandes apparaîtront ici.
          </p>
          <Button asChild className="mt-6">
            <Link to="/boutique">Commencer mes achats</Link>
          </Button>
        </Reveal>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order, index) => {
            const statusMeta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
            const cancelled = order.status === 'cancelled';
            const currentStep = FLOW.indexOf(order.status);

            return (
              <Reveal
                key={order._id}
                delay={index * 70}
                className="card-lift rounded-2xl border border-border/70 bg-card p-6 shadow-soft hover:border-primary/40"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="font-black tracking-tight">{order.orderNumber}</p>
                      <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {formatDateTime(order.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-black text-primary">{formatPrice(order.total)}</p>
                    <p className="text-xs text-muted-foreground">
                      {order.items.length} article{order.items.length > 1 ? 's' : ''}
                    </p>
                  </div>
                </div>

                {!cancelled && currentStep >= 0 && (
                  <div className="mt-6">
                    <div className="flex items-center gap-1.5">
                      {FLOW.map((step, stepIndex) => (
                        <div key={step} className="flex flex-1 items-center gap-1.5">
                          <span
                            className={cn(
                              'h-1.5 flex-1 rounded-full transition-colors duration-500',
                              stepIndex <= currentStep
                                ? 'bg-gradient-to-r from-brand-500 to-brand-600'
                                : 'bg-border'
                            )}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 flex justify-between text-[11px] font-medium text-muted-foreground">
                      <span>Reçue</span>
                      <span className="hidden sm:inline">Confirmée</span>
                      <span className="hidden sm:inline">En préparation</span>
                      <span>Expédiée</span>
                      <span>Livrée</span>
                    </div>
                  </div>
                )}

                <div className="mt-6 border-t border-border pt-5">
                  <div className="flex flex-wrap gap-2">
                    {order.items.slice(0, 5).map((item) => (
                      <div
                        key={item.product}
                        className="flex items-center gap-2 rounded-xl bg-muted px-2.5 py-1.5 text-xs font-medium"
                      >
                        {item.image && (
                          <img
                            src={assetUrl(item.image)}
                            alt=""
                            className="h-7 w-7 rounded-lg object-cover"
                            loading="lazy"
                          />
                        )}
                        <span className="max-w-[12rem] truncate">{item.name}</span>
                        <span className="text-muted-foreground">× {item.quantity}</span>
                      </div>
                    ))}
                    {order.items.length > 5 && (
                      <div className="flex items-center rounded-xl bg-muted px-2.5 py-1.5 text-xs font-medium text-muted-foreground">
                        +{order.items.length - 5}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-5">
                      <span className="inline-flex items-center gap-1.5">
                        <CreditCard className="h-3.5 w-3.5 text-primary" />
                        {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                      </span>
                      {order.paymentStatus && (
                        <Badge variant={(PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.pending).variant}>
                          {(PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.pending).label}
                        </Badge>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <Truck className="h-3.5 w-3.5 text-primary" />
                        {order.customer?.city || 'Livraison à domicile'}
                      </span>
                      {order.status === 'delivered' && (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Commande livrée
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.paymentMethod === 'sebpay' &&
                      order.paymentStatus === 'pending' &&
                      sebpayConfig.enabled &&
                      sebpayConfig.configured ? (
                        <Button
                          size="sm"
                          disabled={payingSebpayId === order.orderNumber}
                          onClick={() => handlePaySebpay(order.orderNumber)}
                        >
                          {payingSebpayId === order.orderNumber ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Smartphone className="h-3.5 w-3.5" />
                          )}
                          Payer via SEBPAY
                        </Button>
                      ) : null}

                      {order.paymentMethod === 'ikeepay' &&
                      order.paymentStatus === 'pending' &&
                      ikeepayConfig.enabled &&
                      ikeepayConfig.publicKey ? (
                        <Button
                          size="sm"
                          onClick={() => {
                            setPayingOrder(order);
                            setIkeepayOpen(true);
                          }}
                        >
                          <Smartphone className="h-3.5 w-3.5" /> Payer via Ikeepay
                        </Button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      )}

      {payingOrder ? (
        <IkeepayCheckoutOverlay
          open={ikeepayOpen}
          publicKey={ikeepayConfig.publicKey}
          amount={payingOrder.total}
          currency={ikeepayConfig.currency || 'XOF'}
          orderId={payingOrder.orderNumber}
          onSuccess={() => {
            setIkeepayOpen(false);
            setPayingOrder(null);
            toast.success('Paiement confirmé !', payingOrder.orderNumber);
            load();
          }}
          onClose={() => {
            setIkeepayOpen(false);
            setPayingOrder(null);
          }}
          onError={(err) => {
            setIkeepayOpen(false);
            setPayingOrder(null);
            toast.error('Vérification échouée', err.message);
          }}
        />
      ) : null}
    </div>
  );
}
