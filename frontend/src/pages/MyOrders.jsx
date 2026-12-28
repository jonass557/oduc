import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Loader2,
  ShoppingBag,
  Truck,
  CheckCircle2,
  CreditCard,
  Smartphone,
  Download,
  Ticket as TicketIcon,
  Calendar,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import api from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import Reveal from '@/components/Reveal';
import MobilePaymentOverlay from '@/components/MobilePaymentOverlay';
import { useToast } from '@/components/ui/toast';
import { useAuth } from '@/contexts/AuthContext';
import { downloadOrderTicketPdf, downloadTicketPdf } from '@/lib/downloadTicketPdf';
import {
  cn,
  formatDateTime,
  formatPrice,
  isTicketLikeItem,
  MOBILE_MONEY_OPERATORS,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_META,
  TICKET_PAYMENT_STATUS_META,
} from '@/lib/utils';
import { assetUrl } from '@/lib/assetUrl';

const FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
const OPERATOR_LABELS = Object.fromEntries(MOBILE_MONEY_OPERATORS.map((o) => [o.id, o.label]));

export default function MyOrdersPage() {
  const toast = useToast();
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [ticketOrders, setTicketOrders] = useState([]);
  const [tab, setTab] = useState('all'); // 'all' | 'products' | 'tickets'
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [inlineConfig, setInlineConfig] = useState({
    enabled: false,
    publicKey: '',
    currency: 'XOF',
    checkoutEndpoint: '',
  });
  const [sebpayConfig, setSebpayConfig] = useState({
    enabled: false,
    configured: false,
    currency: 'XOF',
  });
  const [payingTarget, setPayingTarget] = useState(null); // { reference, amount, email }
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [payingSebpayId, setPayingSebpayId] = useState(null);
  const [downloadingId, setDownloadingId] = useState('');

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [ordersRes, ticketsRes, payRes] = await Promise.all([
        api.get('/orders/mine'),
        api.get('/tickets/orders/mine'),
        api
          .get('/payments/config')
          .catch(() => ({ data: { data: { inlineGateway: {}, sebpay: {} } } })),
      ]);
      setOrders(ordersRes.data.data.orders || []);
      setTicketOrders(ticketsRes.data.data.ticketOrders || []);
      setInlineConfig(payRes.data.data?.inlineGateway || {});
      setSebpayConfig(payRes.data.data?.sebpay || {});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handlePaySebpay = async (orderId) => {
    setPayingSebpayId(orderId);
    try {
      const res = await api.post('/payments/sebpay/session', {
        orderId,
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

  const combined = useMemo(() => {
    const productEntries = orders.map((o) => ({
      kind: 'product',
      id: `order-${o._id}`,
      createdAt: o.createdAt,
      data: o,
    }));
    const ticketEntries = ticketOrders.map((t) => ({
      kind: 'ticket',
      id: `ticket-${t._id}`,
      createdAt: t.createdAt,
      data: t,
    }));

    let list = [...productEntries, ...ticketEntries];
    if (tab === 'products') list = productEntries;
    if (tab === 'tickets') list = ticketEntries;

    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [orders, ticketOrders, tab]);

  const summary = useMemo(() => {
    const paidProducts = orders
      .filter((o) => o.paymentStatus === 'paid')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    const paidTickets = ticketOrders
      .filter((t) => t.paymentStatus === 'paid')
      .reduce((sum, t) => sum + Number(t.total || 0), 0);
    return {
      totalCount: orders.length + ticketOrders.length,
      productCount: orders.length,
      ticketCount: ticketOrders.length,
      totalPaid: paidProducts + paidTickets,
    };
  }, [orders, ticketOrders]);

  const inlineActive = Boolean(
    inlineConfig.enabled && inlineConfig.publicKey && inlineConfig.checkoutEndpoint
  );
  const sebpayActive = Boolean(sebpayConfig.enabled && sebpayConfig.configured);

  return (
    <div className="container py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Mes ordres</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Consultez l’historique complet de tous vos achats : produits de la boutique et billets
            officiels.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw className={cn('mr-2 h-4 w-4', refreshing && 'animate-spin')} />
            Actualiser
          </Button>
          <Button asChild variant="outline">
            <Link to="/boutique">
              <ShoppingBag className="mr-2 h-4 w-4" /> Boutique
            </Link>
          </Button>
          <Button asChild>
            <Link to="/billetterie">
              <TicketIcon className="mr-2 h-4 w-4" /> Billetterie
            </Link>
          </Button>
        </div>
      </div>

      {!loading && !error ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-soft">
            <p className="text-xs text-muted-foreground">Total de mes ordres</p>
            <p className="mt-1 text-2xl font-black">{summary.totalCount}</p>
          </div>
          <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-soft">
            <p className="text-xs text-muted-foreground">Achats boutique</p>
            <p className="mt-1 text-2xl font-black">{summary.productCount}</p>
          </div>
          <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-soft">
            <p className="text-xs text-muted-foreground">Billets commandés</p>
            <p className="mt-1 text-2xl font-black">{summary.ticketCount}</p>
          </div>
          <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-soft">
            <p className="text-xs text-muted-foreground">Montant total payé</p>
            <p className="mt-1 text-2xl font-black text-primary">
              {formatPrice(summary.totalPaid)}
            </p>
          </div>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { id: 'all', label: `Tous mes achats (${summary.totalCount})` },
          { id: 'products', label: `Produits (${summary.productCount})` },
          { id: 'tickets', label: `Billets (${summary.ticketCount})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              'rounded-full border px-4 py-1.5 text-xs font-semibold transition-all',
              tab === item.id
                ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
                : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-primary'
            )}
          >
            {item.label}
          </button>
        ))}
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
          <Button variant="outline" onClick={() => load()}>
            <Loader2 className="mr-2 h-4 w-4" /> Réessayer
          </Button>
        </div>
      ) : combined.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-border/70 bg-card p-16 text-center shadow-soft">
          <Package className="mx-auto h-12 w-12 text-muted-foreground" />
          <p className="mt-4 text-xl font-bold">Aucun ordre dans cette catégorie</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Tous vos achats de produits et billets apparaîtront ici automatiquement.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg">
              <Link to="/boutique">Découvrir la boutique</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/billetterie">Voir la billetterie</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {combined.map((entry, index) => {
            if (entry.kind === 'ticket') {
              const item = entry.data;
              const payMeta =
                TICKET_PAYMENT_STATUS_META[item.paymentStatus] ||
                TICKET_PAYMENT_STATUS_META.pending;
              const img = item.ticketSnapshot?.image || item.ticket?.image;

              return (
                <Reveal
                  key={entry.id}
                  delay={Math.min(index, 6) * 50}
                  className="overflow-hidden rounded-2xl border border-primary/25 bg-card shadow-soft"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 bg-primary/5 px-6 py-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Badge variant="mint" className="gap-1">
                        <TicketIcon className="h-3 w-3" /> Billet Officiel
                      </Badge>
                      <span className="font-mono font-bold tracking-tight text-primary">
                        {item.ticketCode}
                      </span>
                      <Badge variant={payMeta.variant}>{payMeta.label}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </div>
                    <span className="text-lg font-black text-primary">
                      {formatPrice(item.total)}
                    </span>
                  </div>

                  <div className="space-y-4 p-6">
                    <div className="flex flex-wrap items-start gap-4">
                      <div className="grid h-20 w-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-muted">
                        {img ? (
                          <img
                            src={assetUrl(img)}
                            alt={item.ticketSnapshot?.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <TicketIcon className="h-7 w-7 text-primary" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-extrabold">
                            {item.ticketSnapshot?.title || 'Billet Concert'}
                          </h2>
                          <Badge variant="secondary">
                            {item.ticketSnapshot?.tier || 'Standard'}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {item.ticketSnapshot?.concertTitle || 'Concert Oduc'} · {item.quantity}{' '}
                          place(s) × {formatPrice(item.unitPrice)}
                        </p>
                        {(item.ticketSnapshot?.eventDate || item.ticketSnapshot?.venue) && (
                          <div className="flex flex-wrap gap-4 pt-1 text-xs text-muted-foreground">
                            {item.ticketSnapshot?.eventDate ? (
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5 text-primary" />
                                {item.ticketSnapshot.eventDate}
                              </span>
                            ) : null}
                            {item.ticketSnapshot?.venue ? (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-primary" />
                                {item.ticketSnapshot.venue}
                              </span>
                            ) : null}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-4 text-xs text-muted-foreground">
                      <div className="flex flex-wrap items-center gap-4">
                        <span className="inline-flex items-center gap-1.5">
                          <CreditCard className="h-3.5 w-3.5 text-primary" />
                          {item.paymentMethod === 'sebpay'
                            ? 'SEBPAY (Mobile Money)'
                            : OPERATOR_LABELS[item.mobileMoneyOperator] ||
                              'Mobile Money / Carte'}
                        </span>
                        {item.ikeepayRef || item.sebpayTransactionId || item.paymentReference ? (
                          <span className="font-mono">
                            Réf :{' '}
                            {item.sebpayTransactionId ||
                              item.ikeepayRef ||
                              item.paymentReference}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {item.paymentStatus === 'paid' ? (
                          <Button
                            size="sm"
                            disabled={downloadingId === entry.id}
                            onClick={async () => {
                              setDownloadingId(entry.id);
                              try {
                                await downloadTicketPdf(item._id, item.ticketCode);
                                toast.success(
                                  'Téléchargement démarré',
                                  `Billet officiel (${item.ticketCode})`
                                );
                              } catch (err) {
                                toast.error('Téléchargement impossible', err.message);
                              } finally {
                                setDownloadingId('');
                              }
                            }}
                          >
                            {downloadingId === entry.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                            Télécharger le billet officiel (PDF)
                          </Button>
                        ) : null}

                        {item.paymentStatus === 'pending' &&
                        item.paymentMethod !== 'sebpay' &&
                        inlineActive ? (
                          <Button
                            size="sm"
                            onClick={() => {
                              setPayingTarget({
                                reference: item.ticketCode,
                                amount: item.total,
                                email: item.buyer?.email || user?.email || '',
                              });
                              setPaymentModalOpen(true);
                            }}
                          >
                            <Smartphone className="h-3.5 w-3.5" /> Effectuer le paiement
                          </Button>
                        ) : null}

                        {item.paymentStatus === 'pending' &&
                        item.paymentMethod === 'sebpay' &&
                        sebpayActive ? (
                          <Button
                            size="sm"
                            disabled={payingSebpayId === item.ticketCode}
                            onClick={() => handlePaySebpay(item.ticketCode)}
                          >
                            {payingSebpayId === item.ticketCode ? (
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
            }

            const order = entry.data;
            const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
            const currentStep = FLOW.indexOf(order.status);

            return (
              <Reveal
                key={entry.id}
                delay={Math.min(index, 6) * 50}
                className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 bg-muted/30 px-6 py-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge variant="outline" className="gap-1">
                      <ShoppingBag className="h-3 w-3" /> Produit
                    </Badge>
                    <span className="font-bold tracking-tight">{order.orderNumber}</span>
                    <Badge variant={meta.variant}>{meta.label}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(order.createdAt)}
                    </span>
                  </div>
                  <span className="text-lg font-black text-primary">
                    {formatPrice(order.total)}
                  </span>
                </div>

                {order.status !== 'cancelled' && (
                  <div className="border-b border-border/70 px-6 py-4">
                    <div className="flex items-center justify-between gap-2">
                      {FLOW.map((step, i) => {
                        const done = currentStep >= i;
                        const label = ORDER_STATUS_META[step]?.label || step;
                        return (
                          <div
                            key={step}
                            className="flex flex-1 items-center gap-2 last:flex-none"
                          >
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
                      <div
                        key={item.product}
                        className="flex items-center gap-3 rounded-xl border border-border/70 p-2.5"
                      >
                        <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted">
                          {item.image ? (
                            <img
                              src={assetUrl(item.image)}
                              alt={item.name}
                              className="h-full w-full object-cover"
                            />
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
                        <span className="text-sm font-bold">
                          {formatPrice(item.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-4 text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="inline-flex items-center gap-1.5">
                        <CreditCard className="h-3.5 w-3.5 text-primary" />
                        {PAYMENT_METHOD_LABELS[order.paymentMethod] || 'Mobile Money / Carte'}
                      </span>
                      {order.paymentStatus && (
                        <Badge
                          variant={
                            (PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.pending)
                              .variant
                          }
                        >
                          {
                            (PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.pending)
                              .label
                          }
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
                          disabled={downloadingId === entry.id}
                          onClick={async () => {
                            setDownloadingId(entry.id);
                            try {
                              await downloadOrderTicketPdf(order._id, order.orderNumber);
                              toast.success(
                                'Téléchargement démarré',
                                `billet-${order.orderNumber}.pdf`
                              );
                            } catch (err) {
                              toast.error('Téléchargement impossible', err.message);
                            } finally {
                              setDownloadingId('');
                            }
                          }}
                        >
                          {downloadingId === entry.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          Télécharger le billet officiel (PDF)
                        </Button>
                      ) : null}

                      {order.paymentStatus === 'pending' &&
                      order.paymentMethod !== 'cash_on_delivery' &&
                      order.paymentMethod !== 'sebpay' &&
                      inlineActive ? (
                        <Button
                          size="sm"
                          onClick={() => {
                            setPayingTarget({
                              reference: order.orderNumber,
                              amount: order.total,
                              email: order.customer?.email || user?.email || '',
                            });
                            setPaymentModalOpen(true);
                          }}
                        >
                          <Smartphone className="h-3.5 w-3.5" /> Effectuer le paiement
                        </Button>
                      ) : null}

                      {order.paymentMethod === 'sebpay' &&
                      order.paymentStatus === 'pending' &&
                      sebpayActive ? (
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

      {payingTarget ? (
        <MobilePaymentOverlay
          open={paymentModalOpen}
          endpoint={inlineConfig.checkoutEndpoint}
          publicKey={inlineConfig.publicKey}
          amount={payingTarget.amount}
          currency={inlineConfig.currency || 'XOF'}
          usdRate={inlineConfig.usdRate || 575}
          customerEmail={payingTarget.email}
          orderId={payingTarget.reference}
          onSuccess={() => {
            setPaymentModalOpen(false);
            setPayingTarget(null);
            toast.success('Paiement confirmé !', payingTarget.reference);
            load(true);
          }}
          onClose={() => {
            setPaymentModalOpen(false);
            setPayingTarget(null);
          }}
          onError={(err) => {
            toast.error('Paiement non confirmé', err.message);
          }}
        />
      ) : null}
    </div>
  );
}
