import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Loader2, ShoppingBag, Truck, CheckCircle2, CreditCard, Smartphone, Download } from 'lucide-react';
import api from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import Reveal from '@/components/Reveal';
import MobilePaymentOverlay from '@/components/MobilePaymentOverlay';
import { useToast } from '@/components/ui/toast';
import { downloadOrderTicketPdf } from '@/lib/downloadTicketPdf';
import { formatDateTime, formatPrice, isTicketLikeItem, ORDER_STATUS_META, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_META } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { assetUrl } from '@/lib/assetUrl';

const FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export default function MyOrdersPage() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [inlineConfig, setInlineConfig] = useState({ enabled: false, publicKey: '', currency: 'XOF', checkoutEndpoint: '' });
  const [sebpayConfig, setSebpayConfig] = useState({ enabled: false, configured: false, currency: 'XOF' });
  const [payingOrder, setPayingOrder] = useState(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [payingSebpayId, setPayingSebpayId] = useState(null);
  const [downloadingId, setDownloadingId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, payRes] = await Promise.all([
        api.get('/orders/mine'),
        api.get('/payments/config').catch(() => ({ data: { data: { inlineGateway: {}, sebpay: {} } } })),
      ]);
      setOrders(res.data.data.orders);
      setInlineConfig(payRes.data.data?.inlineGateway || {});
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
        <div className="mt-8 rounded-3xl border border-border/70 bg-card p-16 text-center shadow-soft">
          <Package className="mx-auto h-12 w-12 text-muted-foreground" />
          <p className="mt-4 text-xl font-bold">Vous n’avez pas encore passé de commande</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Parcourez notre catalogue et commandez votre premier article.
          </p>
          <Button asChild size="lg" className="mt-6">
            <Link to="/boutique">Découvrir la boutique</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order, index) => {
            const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
            const currentStep = FLOW.indexOf(order.status);

            return (
              <Reveal
                key={order._id}
                delay={index * 60}
                className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 bg-muted/30 px-6 py-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-bold tracking-tight">{order.orderNumber}</span>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(order.createdAt)}
                    </span>
                  </div>
                  <span className="text-lg font-black text-primary">{formatPrice(order.total)}</span>
                </div>

                {order.status !== 'cancelled' && (
                  <div className="border-b border-border/70 px-6 py-4">
                    <div className="flex items-center justify-between gap-2">
                      {FLOW.map((step, i) => {
                        const done = currentStep >= i;
                        const label = ORDER_STATUS_META[step]?.label || step;
                        return (
                          <div key={step} className="flex flex-1 items-center gap-2 last:flex-none">
                            <div className="flex flex-col items-center gap-1">
                              <span
                                className={cn(
                                  'grid h-7 w-7 place-items-center rounded-full text-xs font-bold transition-colors',
                                  done
                                    ? 'bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm'
                                    : 'border border-border bg-background text-muted-foreground'
                                )}
                              >
                                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
                              </span>
                              <span
                                className={cn(
                                  'hidden text-[11px] font-medium sm:block',
                                  done ? 'text-foreground' : 'text-muted-foreground'
                                )}
                              >
                                {label}
                              </span>
                            </div>
                            {i < FLOW.length - 1 && (
                              <span
                                className={cn(
                                  'h-0.5 flex-1 rounded-full transition-colors',
                                  currentStep > i ? 'bg-primary' : 'bg-border'
                                )}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-4 p-6">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {order.items.map((item) => (
                      <div key={item.product} className="flex items-center gap-3 rounded-xl border border-border/70 p-2.5">
                        <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">
                          {item.image ? (
                            <img src={assetUrl(item.image)} alt={item.name} className="h-full w-full object-cover" />
                          ) : (
                            <ShoppingBag className="h-4 w-4 text-primary" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">{item.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.quantity} × {formatPrice(item.price)}
                          </p>
                        </div>
                        <span className="text-sm font-bold">{formatPrice(item.price * item.quantity)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-4 text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="inline-flex items-center gap-1.5">
                        <CreditCard className="h-3.5 w-3.5 text-primary" />
                        {PAYMENT_METHOD_LABELS[order.paymentMethod] || 'Mobile Money'}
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
                      {order.paymentStatus === 'paid' && order.items?.some(isTicketLikeItem) ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={downloadingId === order._id}
                          onClick={async () => {
                            setDownloadingId(order._id);
                            try {
                              await downloadOrderTicketPdf(order._id, order.orderNumber);
                              toast.success('Téléchargement démarré', `billet-${order.orderNumber}.pdf`);
                            } catch (err) {
                              toast.error('Téléchargement impossible', err.message);
                            } finally {
                              setDownloadingId('');
                            }
                          }}
                        >
                          {downloadingId === order._id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          Télécharger billet PDF
                        </Button>
                      ) : null}
                      {order.paymentStatus === 'pending' &&
                      order.paymentMethod !== 'cash_on_delivery' &&
                      order.paymentMethod !== 'sebpay' &&
                      inlineConfig.enabled &&
                      inlineConfig.publicKey &&
                      inlineConfig.checkoutEndpoint ? (
                        <Button
                          size="sm"
                          onClick={() => {
                            setPayingOrder(order);
                            setPaymentModalOpen(true);
                          }}
                        >
                          <Smartphone className="h-3.5 w-3.5" /> Effectuer le paiement
                        </Button>
                      ) : null}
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
                          Effectuer le paiement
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
        <MobilePaymentOverlay
          open={paymentModalOpen}
          endpoint={inlineConfig.checkoutEndpoint}
          publicKey={inlineConfig.publicKey}
          amount={payingOrder.total}
          currency={inlineConfig.currency || 'XOF'}
          usdRate={inlineConfig.usdRate || 575}
          customerEmail={payingOrder.customer?.email || ''}
          orderId={payingOrder.orderNumber}
          onSuccess={() => {
            setPaymentModalOpen(false);
            setPayingOrder(null);
            toast.success('Paiement confirmé !', payingOrder.orderNumber);
            load();
          }}
          onClose={() => {
            setPaymentModalOpen(false);
            setPayingOrder(null);
          }}
          onError={(err) => {
            toast.error('Paiement non confirmé', err.message);
          }}
        />
      ) : null}
    </div>
  );
}
