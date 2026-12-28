import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Ticket as TicketIcon,
  Smartphone,
  ShoppingBag,
  Package,
  Calendar,
  MapPin,
  CheckCircle2,
  Loader2,
  LogOut,
  RefreshCw,
  Megaphone,
  FileText,
  ExternalLink,
  CreditCard,
  LayoutDashboard,
  Download,
  ShoppingCart,
  ShoppingBag as ShoppingBagIcon,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { downloadTicketPdf, downloadOrderTicketPdf } from '@/lib/downloadTicketPdf';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import Reveal from '@/components/Reveal';
import MobilePaymentOverlay from '@/components/MobilePaymentOverlay';
import { useToast } from '@/components/ui/toast';
import { assetUrl } from '@/lib/assetUrl';
import {
  cn,
  formatDateTime,
  formatPrice,
  isTicketLikeItem,
  MOBILE_MONEY_OPERATORS,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
  TICKET_PAYMENT_STATUS_META,
} from '@/lib/utils';

const OPERATOR_LABELS = Object.fromEntries(MOBILE_MONEY_OPERATORS.map((o) => [o.id, o.label]));

export default function UserDashboard() {
  const { user, logout, isAdmin } = useAuth();
  const { addTicket } = useCart();
  const navigate = useNavigate();
  const toast = useToast();

  const [tab, setTab] = useState('buy');
  const [banners, setBanners] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [ticketOrders, setTicketOrders] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [inlineConfig, setInlineConfig] = useState({ enabled: false, publicKey: '', currency: 'XOF', checkoutEndpoint: '' });
  const [sebpayConfig, setSebpayConfig] = useState({ enabled: false, configured: false, currency: 'XOF' });
  const [payingInline, setPayingInline] = useState(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [payingSebpayId, setPayingSebpayId] = useState(null);
  const [downloadingPdfId, setDownloadingPdfId] = useState('');

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [bannersRes, ticketsRes, myTicketsRes, myOrdersRes, payRes] = await Promise.all([
        api.get('/concert-banners?placement=tickets').catch(() => ({ data: { data: { banners: [] } } })),
        api.get('/tickets'),
        api.get('/tickets/orders/mine'),
        api.get('/orders/mine'),
        api.get('/payments/config').catch(() => ({ data: { data: { inlineGateway: {}, sebpay: {} } } })),
      ]);
      setBanners(bannersRes.data.data.banners || []);
      setTickets(ticketsRes.data.data.tickets || []);
      setTicketOrders(myTicketsRes.data.data.ticketOrders || []);
      setOrders(myOrdersRes.data.data.orders || []);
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

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const totalSeatsBought = ticketOrders.reduce((sum, item) => sum + (item.quantity || 0), 0);

  return (
    <div className="container py-10 sm:py-12">
      {/* En-tête Dashboard Client */}
      <Reveal className="relative overflow-hidden rounded-3xl border border-primary/20 bg-brand-900 p-6 text-white shadow-brand sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
        <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-brand-500/30 blur-3xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-accent">
              <LayoutDashboard className="h-3.5 w-3.5" />
              Mon Dashboard Client
            </span>
            <h1 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
              Bienvenue, {user?.firstName} {user?.lastName}
            </h1>
            <p className="mt-1 text-sm text-brand-100/80">
              Achetez vos tickets de concert par Mobile Money et retrouvez vos achats.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              asChild
              variant="outline"
              className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <Link to="/mes-ordres">Mes ordres</Link>
            </Button>
            {isAdmin ? (
              <Button
                asChild
                variant="outline"
                className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              >
                <Link to="/admin">Administration</Link>
              </Button>
            ) : null}
            <Button
              variant="outline"
              onClick={() => load(true)}
              disabled={refreshing}
              className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
              Actualiser
            </Button>
            <Button
              variant="outline"
              onClick={handleLogout}
              className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
              Déconnexion
            </Button>
          </div>
        </div>

        <div className="relative mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur">
            <p className="text-xs text-brand-100/75">Tickets disponibles</p>
            <p className="mt-1 text-2xl font-black">{tickets.length}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur">
            <p className="text-xs text-brand-100/75">Mes places achetées</p>
            <p className="mt-1 text-2xl font-black">{totalSeatsBought}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 backdrop-blur">
            <p className="text-xs text-brand-100/75">Commandes boutique</p>
            <p className="mt-1 text-2xl font-black">{orders.length}</p>
          </div>
        </div>
      </Reveal>

      {/* Onglets */}
      <div className="mt-8 flex flex-wrap gap-2">
        {[
          { id: 'buy', label: 'Acheter des tickets (Mobile Money)', icon: Smartphone },
          { id: 'my-tickets', label: `Mes tickets (${ticketOrders.length})`, icon: TicketIcon },
          { id: 'orders', label: `Mes commandes (${orders.length})`, icon: Package },
        ].map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all',
                active
                  ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
                  : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary'
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-72 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-12 text-center">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" onClick={() => load()}>
            <Loader2 className="mr-2 h-4 w-4" /> Réessayer
          </Button>
        </div>
      ) : tab === 'buy' ? (
        <div className="mt-8 space-y-8">
          {/* Bannière concert en cours */}
          {banners[0] ? (
            <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-soft">
              <div className="grid items-center md:grid-cols-[1fr_1.2fr]">
                <div className="relative aspect-[16/10] h-full overflow-hidden bg-muted">
                  {banners[0].fileType === 'video' ? (
                    <video
                      src={assetUrl(banners[0].fileUrl)}
                      controls
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : banners[0].fileType === 'pdf' ? (
                    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                      <FileText className="h-10 w-10 text-primary" />
                      <a
                        href={assetUrl(banners[0].fileUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
                      >
                        Voir le programme (PDF) <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  ) : (
                    <img
                      src={assetUrl(banners[0].fileUrl)}
                      alt={banners[0].title}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="p-6 sm:p-8">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                    <Megaphone className="h-3.5 w-3.5" /> Concert à l’affiche
                  </span>
                  <h2 className="mt-3 text-2xl font-black">{banners[0].title}</h2>
                  {banners[0].subtitle ? (
                    <p className="mt-2 text-sm text-muted-foreground">{banners[0].subtitle}</p>
                  ) : null}
                  {(banners[0].eventDate || banners[0].venue) && (
                    <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
                      {banners[0].eventDate ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-primary" />
                          {banners[0].eventDate}
                        </span>
                      ) : null}
                      {banners[0].venue ? (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-primary" />
                          {banners[0].venue}
                        </span>
                      ) : null}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {tickets.length === 0 ? (
            <div className="rounded-3xl border border-border/70 bg-card p-12 text-center shadow-soft">
              <TicketIcon className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-4 text-lg font-bold">Aucun ticket publié pour le moment</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Les prochains tickets de concert apparaîtront ici dès leur publication.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {tickets.map((ticket, index) => {
                const soldOut = ticket.quantity <= 0;
                return (
                  <Reveal
                    key={ticket._id}
                    delay={index * 60}
                    className="card-lift group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft hover:border-primary/40"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                      {ticket.image ? (
                        <img
                          src={assetUrl(ticket.image)}
                          alt={ticket.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="grid h-full place-items-center">
                          <TicketIcon className="h-10 w-10 text-primary/60" />
                        </div>
                      )}
                      <Badge className="absolute left-3 top-3">{ticket.tier || 'Standard'}</Badge>
                      <Badge
                        variant={soldOut ? 'destructive' : 'mint'}
                        className="absolute right-3 top-3"
                      >
                        {soldOut ? 'Épuisé' : `${ticket.quantity} disponibles`}
                      </Badge>
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      {ticket.concertTitle ? (
                        <p className="text-xs font-bold uppercase tracking-wider text-primary">
                          {ticket.concertTitle}
                        </p>
                      ) : null}
                      <h3 className="mt-1 text-lg font-extrabold">{ticket.title}</h3>
                      {ticket.description ? (
                        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                          {ticket.description}
                        </p>
                      ) : null}

                      {(ticket.eventDate || ticket.venue) && (
                        <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                          {ticket.eventDate ? (
                            <p className="flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-primary" />
                              {ticket.eventDate}
                            </p>
                          ) : null}
                          {ticket.venue ? (
                            <p className="flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-primary" />
                              {ticket.venue}
                            </p>
                          ) : null}
                        </div>
                      )}

                      <div className="mt-auto border-t border-border/70 pt-4">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs text-muted-foreground">Prix</span>
                          <span className="text-xl font-black text-primary">
                            {formatPrice(ticket.price)}
                          </span>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={soldOut}
                            onClick={() => addTicket(ticket, 1)}
                            className="w-full px-2 text-xs"
                          >
                            <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
                            Panier
                          </Button>
                          <Button
                            asChild={!soldOut}
                            size="sm"
                            disabled={soldOut}
                            className="w-full px-2 text-xs"
                          >
                            {soldOut ? (
                              <span>Épuisé</span>
                            ) : (
                              <Link to={`/billetterie/${ticket.slug || ticket._id}`}>
                                <ShoppingBagIcon className="h-3.5 w-3.5 shrink-0" />
                                Acheter
                              </Link>
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      ) : tab === 'my-tickets' ? (
        <div className="mt-8">
          {ticketOrders.length === 0 ? (
            <div className="rounded-3xl border border-border/70 bg-card p-12 text-center shadow-soft">
              <TicketIcon className="mx-auto h-10 w-10 text-primary/60" />
              <p className="mt-4 text-lg font-bold">Vous n’avez pas encore acheté de ticket</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Sélectionnez un pass concert et payez en quelques secondes par Mobile Money.
              </p>
              <Button className="mt-6" onClick={() => setTab('buy')}>
                <Smartphone className="h-4 w-4" />
                Acheter un ticket
              </Button>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {ticketOrders.map((item, index) => {
                const statusMeta =
                  TICKET_PAYMENT_STATUS_META[item.paymentStatus] || TICKET_PAYMENT_STATUS_META.paid;
                return (
                  <Reveal
                    key={item._id}
                    delay={index * 60}
                    className="overflow-hidden rounded-2xl border border-primary/20 bg-card shadow-soft"
                  >
                    <div className="flex items-start gap-4 border-b border-dashed border-border p-5">
                      <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted">
                        {item.ticketSnapshot?.image ? (
                          <img
                            src={assetUrl(item.ticketSnapshot.image)}
                            alt={item.ticketSnapshot.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <TicketIcon className="h-6 w-6 text-primary" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="mint">{item.ticketSnapshot?.tier || 'Pass'}</Badge>
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        </div>
                        <h3 className="mt-2 truncate text-lg font-extrabold">
                          {item.ticketSnapshot?.title}
                        </h3>
                        {item.ticketSnapshot?.concertTitle ? (
                          <p className="text-xs text-muted-foreground">
                            {item.ticketSnapshot.concertTitle}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 bg-muted/30 p-5 text-sm">
                      <div>
                        <p className="text-xs text-muted-foreground">Code du ticket</p>
                        <p className="font-mono font-black text-primary">{item.ticketCode}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Opérateur &amp; N°</p>
                        <p className="font-semibold">
                          {OPERATOR_LABELS[item.mobileMoneyOperator] || item.mobileMoneyOperator} ·{' '}
                          {item.mobileMoneyPhone}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Quantité</p>
                        <p className="font-bold">
                          {item.quantity} {item.quantity > 1 ? 'places' : 'place'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Total payé</p>
                        <p className="font-black text-primary">{formatPrice(item.total)}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-3 text-xs text-muted-foreground">
                      <span>Réf : {item.sebpayTransactionId || item.paymentReference || 'En attente'}</span>
                      <div className="flex items-center gap-2">
                        {item.paymentStatus === 'paid' ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={downloadingPdfId === item._id}
                            onClick={async () => {
                              setDownloadingPdfId(item._id);
                              try {
                                await downloadTicketPdf(item._id, item.ticketCode);
                                toast.success('Téléchargement démarré', `billet-${item.ticketCode}.pdf`);
                              } catch (err) {
                                toast.error('Téléchargement impossible', err.message);
                              } finally {
                                setDownloadingPdfId('');
                              }
                            }}
                          >
                            {downloadingPdfId === item._id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                            Télécharger PDF
                          </Button>
                        ) : null}
                        {item.paymentStatus === 'pending' &&
                        item.paymentMethod !== 'sebpay' &&
                        inlineConfig.enabled &&
                        inlineConfig.publicKey &&
                        inlineConfig.checkoutEndpoint ? (
                          <Button
                            size="sm"
                            onClick={() => {
                              setPayingInline({ orderId: item.ticketCode, amount: item.total });
                              setPaymentModalOpen(true);
                            }}
                          >
                            <Smartphone className="h-3.5 w-3.5" /> Effectuer le paiement
                          </Button>
                        ) : null}
                        {item.paymentStatus === 'pending' &&
                        item.paymentMethod === 'sebpay' &&
                        sebpayConfig.enabled &&
                        sebpayConfig.configured ? (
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
                        <span>{formatDateTime(item.createdAt)}</span>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-8">
          {orders.length === 0 ? (
            <div className="rounded-3xl border border-border/70 bg-card p-12 text-center shadow-soft">
              <Package className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-4 text-lg font-bold">Aucune commande boutique</p>
              <Button asChild className="mt-5">
                <Link to="/boutique">
                  <ShoppingBag className="h-4 w-4" />
                  Visiter la boutique
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => {
                const statusMeta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
                return (
                  <div
                    key={order._id}
                    className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-black">{order.orderNumber}</span>
                          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatDateTime(order.createdAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-black text-primary">{formatPrice(order.total)}</p>
                        <p className="text-xs text-muted-foreground">
                          <CreditCard className="mr-1 inline h-3 w-3" />
                          {PAYMENT_METHOD_LABELS[order.paymentMethod] || 'Mobile Money sécurisé'}
                        </p>
                      </div>
                    </div>
                    {order.status === 'delivered' ? (
                      <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Commande livrée
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {order.paymentStatus === 'paid' && order.items?.some(isTicketLikeItem) ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={downloadingPdfId === order._id}
                          onClick={async () => {
                            setDownloadingPdfId(order._id);
                            try {
                              await downloadOrderTicketPdf(order._id, order.orderNumber);
                              toast.success('Téléchargement démarré', `billet-${order.orderNumber}.pdf`);
                            } catch (err) {
                              toast.error('Téléchargement impossible', err.message);
                            } finally {
                              setDownloadingPdfId('');
                            }
                          }}
                        >
                          {downloadingPdfId === order._id ? (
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
                            setPayingInline({ orderId: order.orderNumber, amount: order.total });
                            setPaymentModalOpen(true);
                          }}
                        >
                          <Smartphone className="h-3.5 w-3.5" /> Effectuer le paiement
                        </Button>
                      ) : null}
                      {order.paymentStatus === 'pending' &&
                      order.paymentMethod === 'sebpay' &&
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
                );
              })}
            </div>
          )}
        </div>
      )}

      {payingInline ? (
        <MobilePaymentOverlay
          open={paymentModalOpen}
          endpoint={inlineConfig.checkoutEndpoint}
          publicKey={inlineConfig.publicKey}
          amount={payingInline.amount}
          currency={inlineConfig.currency || 'XOF'}
          usdRate={inlineConfig.usdRate || 575}
          customerEmail={user?.email || ''}
          orderId={payingInline.orderId}
          onSuccess={() => {
            setPaymentModalOpen(false);
            setPayingInline(null);
            toast.success('Paiement confirmé !', payingInline.orderId);
            load(true);
          }}
          onClose={() => {
            setPaymentModalOpen(false);
            setPayingInline(null);
          }}
          onError={(err) => {
            toast.error('Paiement non confirmé', err.message);
          }}
        />
      ) : null}

    </div>
  );
}
