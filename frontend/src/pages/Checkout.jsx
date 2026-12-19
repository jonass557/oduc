import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  ShoppingCart,
  CheckCircle2,
  Smartphone,
  Banknote,
  Truck,
  CreditCard,
  ShieldCheck,
  PartyPopper,
  Download,
  Mail,
  Ticket as TicketIcon,
  Clock,
  Globe,
} from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/toast';
import api from '@/lib/api';
import { assetUrl } from '@/lib/assetUrl';
import { downloadTicketPdf, downloadOrderTicketPdf } from '@/lib/downloadTicketPdf';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import Reveal from '@/components/Reveal';
import MobilePaymentOverlay from '@/components/MobilePaymentOverlay';
import AuthRequiredModal from '@/components/AuthRequiredModal';
import { cn, formatPrice, isTicketLikeItem, MOBILE_MONEY_OPERATORS } from '@/lib/utils';

const DIRECT_OPERATORS = MOBILE_MONEY_OPERATORS.filter((op) =>
  ['mtn', 'orange', 'moov', 'wave'].includes(op.id)
);

const checkoutSchema = z.object({
  fullName: z.string().min(2, 'Nom complet requis'),
  email: z.string().email('Email invalide'),
  phone: z.string().min(6, 'Numéro de téléphone requis'),
  address: z.string().optional(),
  city: z.string().optional(),
  notes: z.string().max(1000).optional(),
  paymentMethod: z.enum(['sebpay', 'online', 'mobile_money', 'cash_on_delivery']),
  mobileMoneyOperator: z.enum(['mtn', 'orange', 'moov', 'wave']).default('mtn'),
  mtnPhone: z.string().optional(),
});

const SHIPPING_FEE = 0;

const STEPS = [
  { label: 'Panier', icon: ShoppingCart, done: true },
  { label: 'Informations & paiement', icon: CreditCard, active: true },
  { label: 'Confirmation', icon: CheckCircle2 },
];

export default function CheckoutPage() {
  const { items, productItems, ticketItems, hasProducts, hasTickets, subtotal, clearCart } =
    useCart();
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const containsTickets = hasTickets || items.some(isTicketLikeItem);
  const onlyTickets = items.length > 0 && items.every(isTicketLikeItem);

  const [submitting, setSubmitting] = useState(false);
  const [configLoading, setConfigLoading] = useState(true);
  const [configError, setConfigError] = useState(false);
  const [done, setDone] = useState(null); // { order, ticketOrders, hasTicketProduct }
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
  const [pendingOnline, setPendingOnline] = useState(null); // { order, ticketOrders, reference, amount, hasTicketProduct }
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingCheckoutData, setPendingCheckoutData] = useState(null);
  const [downloadingId, setDownloadingId] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: user ? `${user.firstName} ${user.lastName}`.trim() : '',
      email: user?.email || '',
      phone: user?.phone || '',
      mtnPhone: user?.phone || '',
      paymentMethod: 'online',
      mobileMoneyOperator: 'mtn',
    },
  });

  const loadPaymentConfig = async (attempt = 0) => {
    setConfigLoading(true);
    setConfigError(false);
    try {
      const res = await api.get('/payments/config');
      const inline = res.data.data?.inlineGateway || {};
      const seb = res.data.data?.sebpay || {};
      setInlineConfig(inline);
      setSebpayConfig(seb);
      if (seb.enabled && seb.configured) {
        setValue('paymentMethod', 'sebpay');
      } else if (inline.enabled && inline.publicKey && inline.checkoutEndpoint) {
        setValue('paymentMethod', 'online');
      } else {
        setValue('paymentMethod', 'mobile_money');
      }
      setConfigLoading(false);
    } catch {
      if (attempt < 1) {
        setTimeout(() => loadPaymentConfig(attempt + 1), 1200);
        return;
      }
      setConfigError(true);
      setConfigLoading(false);
    }
  };

  useEffect(() => {
    loadPaymentConfig();
  }, [setValue]);

  const inlineActive = Boolean(
    inlineConfig.enabled && inlineConfig.publicKey && inlineConfig.checkoutEndpoint
  );
  const sebpayActive = Boolean(sebpayConfig.enabled && sebpayConfig.configured);

  useEffect(() => {
    if (containsTickets && watch('paymentMethod') === 'cash_on_delivery') {
      setValue('paymentMethod', sebpayActive ? 'sebpay' : inlineActive ? 'online' : 'mobile_money');
    }
  }, [containsTickets, sebpayActive, inlineActive, setValue, watch]);

  const paymentMethod = watch('paymentMethod');
  const mobileMoneyOperator = watch('mobileMoneyOperator');

  if (items.length === 0 && !done && !pendingOnline) {
    return (
      <div className="container py-24">
        <Reveal className="mx-auto max-w-md rounded-3xl border border-border/70 bg-card p-12 text-center shadow-soft">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 text-primary">
            <ShoppingCart className="h-8 w-8" />
          </span>
          <h1 className="mt-6 text-2xl font-black">Votre panier est vide</h1>
          <p className="mt-2 text-muted-foreground">
            Ajoutez des produits ou billets de concert avant de commander.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg">
              <Link to="/boutique">Voir la boutique</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/billetterie">Billetterie</Link>
            </Button>
          </div>
        </Reveal>
      </div>
    );
  }

  // Écran d'attente si l'utilisateur ferme la fenêtre de paiement avant validation
  if (pendingOnline && !done) {
    return (
      <div className="container py-20">
        <Reveal className="mx-auto max-w-lg rounded-3xl border border-amber-500/25 bg-card p-8 text-center shadow-soft sm:p-10">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-500/15 text-amber-600">
            <Clock className="h-8 w-8" />
          </span>
          <h1 className="mt-5 text-2xl font-black">Paiement en attente</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Votre référence{' '}
            <span className="font-mono font-bold text-foreground">{pendingOnline.reference}</span>{' '}
            ({formatPrice(pendingOnline.amount)}) est prête. Cliquez ci-dessous pour sélectionner
            votre pays, votre opérateur Mobile Money et effectuer le paiement.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={() => setPaymentModalOpen(true)}>
              <Smartphone className="h-4 w-4" />
              Effectuer le paiement
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to={pendingOnline.ticketOrders?.length ? '/dashboard' : '/mes-commandes'}>
                Voir mes commandes
              </Link>
            </Button>
          </div>
        </Reveal>

        <MobilePaymentOverlay
          open={paymentModalOpen}
          endpoint={inlineConfig.checkoutEndpoint}
          publicKey={inlineConfig.publicKey}
          amount={pendingOnline.amount}
          currency={inlineConfig.currency || 'XOF'}
          orderId={pendingOnline.reference}
          onSuccess={(result) => {
            setPaymentModalOpen(false);
            clearCart();
            const confirmedOrder =
              result?.type === 'order'
                ? result.record || { ...pendingOnline.order, paymentStatus: 'paid' }
                : pendingOnline.order;
            const confirmedTickets =
              result?.type === 'ticket' && result.record
                ? [result.record]
                : (pendingOnline.ticketOrders || []).map((t) => ({ ...t, paymentStatus: 'paid' }));
            setDone({
              order: confirmedOrder,
              ticketOrders: confirmedTickets,
              hasTicketProduct: pendingOnline.hasTicketProduct,
            });
            setPendingOnline(null);
            toast.success('Paiement confirmé !', 'Vous pouvez maintenant télécharger votre billet.');
          }}
          onClose={() => setPaymentModalOpen(false)}
          onError={(err) => {
            toast.error('Paiement non confirmé', err.message);
          }}
        />
      </div>
    );
  }

  const handleDownloadTicketOrderPdf = async (ticketOrder) => {
    setDownloadingId(ticketOrder._id);
    try {
      await downloadTicketPdf(ticketOrder._id, ticketOrder.ticketCode);
      toast.success('Téléchargement démarré', `billet-${ticketOrder.ticketCode}.pdf`);
    } catch (err) {
      toast.error('Téléchargement impossible', err.message);
    } finally {
      setDownloadingId('');
    }
  };

  const handleDownloadOrderTicketPdf = async (order) => {
    setDownloadingId(order._id);
    try {
      await downloadOrderTicketPdf(order._id, order.orderNumber);
      toast.success('Téléchargement démarré', `billet-${order.orderNumber}.pdf`);
    } catch (err) {
      toast.error('Téléchargement impossible', err.message);
    } finally {
      setDownloadingId('');
    }
  };

  if (done) {
    const { order, ticketOrders = [], hasTicketProduct } = done;
    const orderContainsTickets =
      Boolean(hasTicketProduct) || Boolean(order?.items?.some(isTicketLikeItem));

    return (
      <div className="container py-20">
        <Reveal className="mx-auto max-w-xl rounded-3xl border border-primary/20 bg-gradient-to-br from-brand-50 via-background to-accent/20 p-8 shadow-soft sm:p-10">
          <div className="text-center">
            <span className="animate-pulse-ring mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white">
              <PartyPopper className="h-9 w-9" />
            </span>
            <h1 className="mt-6 text-3xl font-black tracking-tight">
              {ticketOrders.length > 0 || orderContainsTickets
                ? 'Paiement validé — Billet prêt !'
                : 'Commande confirmée !'}
            </h1>
            {order ? (
              <p className="mx-auto mt-3 max-w-md text-muted-foreground">
                Référence{' '}
                <span className="font-mono font-bold text-foreground">{order.orderNumber}</span>{' '}
                enregistrée avec succès.
              </p>
            ) : null}
          </div>

          {order && orderContainsTickets && order.paymentStatus === 'paid' ? (
            <div className="mt-6 rounded-2xl border border-primary/25 bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">
                    Votre billet officiel PDF
                  </p>
                  <p className="mt-0.5 font-bold">
                    {order.items?.find(isTicketLikeItem)?.name || order.orderNumber}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Mail className="h-3.5 w-3.5 text-primary" />
                    Disponible immédiatement en téléchargement et envoyé à {order.customer?.email}
                  </p>
                </div>
                <Button
                  size="lg"
                  onClick={() => handleDownloadOrderTicketPdf(order)}
                  disabled={downloadingId === order._id}
                  className="w-full sm:w-auto"
                >
                  {downloadingId === order._id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  Télécharger mon billet (PDF)
                </Button>
              </div>
            </div>
          ) : null}

          {ticketOrders.length > 0 ? (
            <div className="mt-6 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Vos billets PDF ({ticketOrders.length})
              </p>
              {ticketOrders.map((tOrder) => (
                <div
                  key={tOrder._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-card p-4"
                >
                  <div>
                    <p className="font-bold">{tOrder.ticketSnapshot?.title}</p>
                    <p className="font-mono text-xs font-black text-primary">
                      {tOrder.ticketCode} · × {tOrder.quantity}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Mail className="h-3 w-3 text-primary" />
                      {tOrder.emailSent
                        ? `Envoyé par email à ${tOrder.buyer?.email}`
                        : `Téléchargeable immédiatement (${tOrder.buyer?.email})`}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleDownloadTicketOrderPdf(tOrder)}
                    disabled={downloadingId === tOrder._id}
                  >
                    {downloadingId === tOrder._id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    Télécharger PDF
                  </Button>
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="group">
              <Link to={ticketOrders.length > 0 ? '/dashboard' : '/mes-commandes'}>
                {ticketOrders.length > 0 ? 'Accéder à mon dashboard' : 'Voir mes commandes'}
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/boutique">Continuer mes achats</Link>
            </Button>
          </div>
        </Reveal>
      </div>
    );
  }

  const total = subtotal + SHIPPING_FEE;

  const submitOrder = async (data) => {
    setSubmitting(true);
    try {
      const mmPhone = (data.mtnPhone || data.phone || '').trim();
      let createdOrder = null;
      const createdTickets = [];
      const hasTicketProd = productItems.some(isTicketLikeItem);

      if (hasProducts) {
        const orderPayload = {
          customer: {
            fullName: data.fullName,
            email: data.email,
            phone: data.phone,
            address: data.address?.trim() || 'E-ticket numérique',
            city: data.city || '',
            notes: data.notes || '',
          },
          items: productItems.map((i) => ({
            product: i.product,
            name: i.name,
            price: i.price,
            quantity: i.quantity,
            image: i.image,
          })),
          shippingFee: SHIPPING_FEE,
          paymentMethod: data.paymentMethod,
          mobileMoneyOperator:
            data.paymentMethod === 'mobile_money' ? data.mobileMoneyOperator : '',
          mtnPhone: data.paymentMethod === 'mobile_money' ? mmPhone : data.phone,
        };
        const res = await api.post('/orders', orderPayload);
        createdOrder = res.data.data.order;
      }

      if (hasTickets) {
        const ticketMethod =
          data.paymentMethod === 'sebpay'
            ? 'sebpay'
            : data.paymentMethod === 'online'
              ? 'online'
              : 'mobile_money';
        for (const tItem of ticketItems) {
          const tRes = await api.post(`/tickets/${tItem.ticket}/purchase`, {
            quantity: tItem.quantity,
            paymentMethod: ticketMethod,
            mobileMoneyOperator:
              ticketMethod === 'mobile_money' ? data.mobileMoneyOperator : ticketMethod,
            mobileMoneyPhone: mmPhone || data.phone,
            buyer: {
              fullName: data.fullName,
              email: data.email,
              phone: data.phone,
            },
          });
          createdTickets.push(tRes.data.data.ticketOrder);
        }
      }

      if (data.paymentMethod === 'sebpay') {
        const primaryRef = createdOrder?.orderNumber || createdTickets[0]?.ticketCode;
        const sessRes = await api.post('/payments/sebpay/session', {
          orderId: primaryRef,
          origin: window.location.origin,
        });
        const checkoutUrl = sessRes.data.data?.checkoutUrl;
        if (!checkoutUrl) {
          throw new Error('URL de paiement SEBPAY introuvable.');
        }
        window.location.href = checkoutUrl;
        return;
      }

      if (data.paymentMethod === 'online' || inlineActive) {
        if (data.paymentMethod !== 'cash_on_delivery') {
          const primaryRef = createdOrder?.orderNumber || createdTickets[0]?.ticketCode;
          setPendingOnline({
            order: createdOrder,
            ticketOrders: createdTickets,
            reference: primaryRef,
            amount: total,
            hasTicketProduct: hasTicketProd,
          });
          setPaymentModalOpen(true);
          return;
        }
      }

      if (data.paymentMethod !== 'cash_on_delivery') {
        toast.error(
          'Passerelle de paiement indisponible',
          'Veuillez réessayer ou contacter l’administrateur pour activer le paiement Mobile Money.'
        );
        return;
      }

      clearCart();
      setDone({ order: createdOrder, ticketOrders: createdTickets, hasTicketProduct: hasTicketProd });
      toast.success('Commande enregistrée !', `Commande ${createdOrder?.orderNumber || ''}`);
    } catch (err) {
      toast.error('Échec du paiement', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmit = async (data) => {
    if (!onlyTickets && hasProducts && (!data.address || data.address.trim().length < 5)) {
      setError('address', { message: 'Adresse de livraison requise (5 caractères minimum)' });
      return;
    }

    if (data.paymentMethod === 'mobile_money') {
      const num = (data.mtnPhone || '').trim();
      if (num.length < 6) {
        setError('mtnPhone', { message: 'Veuillez saisir votre numéro Mobile Money' });
        return;
      }
    }

    if (!isAuthenticated) {
      setPendingCheckoutData(data);
      setAuthModalOpen(true);
      return;
    }
    await submitOrder(data);
  };

  const hasAnyOnlineGateway = sebpayActive || inlineActive;

  const paymentOptions = [
    ...(sebpayActive
      ? [
          {
            value: 'sebpay',
            icon: Globe,
            title: 'Paiement Mobile Money (SEBPAY)',
            text: 'Sélectionnez votre pays et votre opérateur (MTN, Orange, Moov, Wave…)',
          },
        ]
      : []),
    ...(inlineActive
      ? [
          {
            value: 'online',
            icon: Globe,
            title: 'Paiement Mobile Money (Multi-pays)',
            text: 'Choisissez votre pays puis votre opérateur (MTN, Orange, Moov, Wave…) et validez votre paiement',
          },
        ]
      : []),
    ...(!hasAnyOnlineGateway
      ? [
          {
            value: 'mobile_money',
            icon: Smartphone,
            title: 'Mobile Money',
            text: 'Choisissez votre opérateur (MTN, Orange, Moov, Wave) et saisissez votre numéro',
          },
        ]
      : []),
    ...(!containsTickets
      ? [
          {
            value: 'cash_on_delivery',
            icon: Banknote,
            title: 'Paiement à la livraison',
            text: 'Payez en espèces à la réception',
          },
        ]
      : []),
  ];

  const isCashOnDelivery = paymentMethod === 'cash_on_delivery';

  return (
    <div className="container py-12">
      <Button asChild variant="ghost" size="sm" className="-ml-3 mb-6 text-muted-foreground">
        <Link to="/panier">
          <ArrowLeft className="mr-2 h-4 w-4" /> Retour au panier
        </Link>
      </Button>

      <h1 className="text-3xl font-black tracking-tight">
        {onlyTickets ? 'Paiement de vos billets' : 'Finaliser la commande'}
      </h1>

      <ol className="mt-8 flex flex-wrap items-center gap-3 sm:gap-6">
        {STEPS.map((step, index) => (
          <li key={step.label} className="flex items-center gap-3">
            <span
              className={cn(
                'grid h-9 w-9 place-items-center rounded-full text-sm font-bold transition-colors',
                step.done
                  ? 'bg-emerald-500 text-white'
                  : step.active
                    ? 'bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand'
                    : 'border border-border bg-background text-muted-foreground'
              )}
            >
              {step.done ? <CheckCircle2 className="h-4 w-4" /> : <step.icon className="h-4 w-4" />}
            </span>
            <span
              className={cn(
                'text-sm font-semibold',
                step.active ? 'text-foreground' : 'text-muted-foreground'
              )}
            >
              {step.label}
            </span>
            {index < STEPS.length - 1 && (
              <span className="hidden h-px w-8 bg-border sm:block lg:w-16" />
            )}
          </li>
        ))}
      </ol>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Reveal className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                {onlyTickets ? <TicketIcon className="h-5 w-5" /> : <Truck className="h-5 w-5" />}
              </span>
              <h2 className="text-lg font-bold">
                {onlyTickets ? 'Informations du participant (envoi billet PDF)' : 'Informations de livraison'}
              </h2>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Nom complet *</Label>
                <Input className="mt-1.5" placeholder="Jean Kouassi" {...register('fullName')} />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-destructive">{errors.fullName.message}</p>
                )}
              </div>
              <div>
                <Label>Email {containsTickets ? '(réception billet PDF)' : ''} *</Label>
                <Input className="mt-1.5" type="email" placeholder="jean@email.com" {...register('email')} />
                {errors.email && (
                  <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>
                )}
              </div>
              <div>
                <Label>Téléphone *</Label>
                <Input className="mt-1.5" placeholder="07 00 00 00 00" {...register('phone')} />
                {errors.phone && (
                  <p className="mt-1 text-xs text-destructive">{errors.phone.message}</p>
                )}
              </div>
              {!onlyTickets ? (
                <>
                  <div>
                    <Label>Ville</Label>
                    <Input className="mt-1.5" placeholder="Abidjan" {...register('city')} />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Adresse de livraison *</Label>
                    <Input
                      className="mt-1.5"
                      placeholder="Quartier, rue, repère…"
                      {...register('address')}
                    />
                    {errors.address && (
                      <p className="mt-1 text-xs text-destructive">{errors.address.message}</p>
                    )}
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Notes (optionnel)</Label>
                    <Textarea
                      className="mt-1.5"
                      placeholder="Instructions particulières…"
                      {...register('notes')}
                    />
                  </div>
                </>
              ) : null}
            </div>
          </Reveal>

          <Reveal delay={100} className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                <CreditCard className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-bold">Mode de paiement</h2>
                {containsTickets ? (
                  <p className="text-xs text-muted-foreground">
                    Pour les billets, le règlement s’effectue exclusivement par paiement Mobile Money en ligne.
                  </p>
                ) : null}
              </div>
            </div>

            {configLoading ? (
              <div className="mt-5 flex items-center gap-3 rounded-2xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Chargement des moyens de paiement sécurisés…
              </div>
            ) : configError ? (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-xs text-destructive">
                <span>Impossible de charger la passerelle de paiement. Vérifiez votre connexion.</span>
                <Button type="button" size="sm" variant="outline" onClick={() => loadPaymentConfig()}>
                  Réessayer
                </Button>
              </div>
            ) : (
            <div className="mt-5 space-y-3">
              {paymentOptions.map((option) => {
                const selected = paymentMethod === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() =>
                      setValue('paymentMethod', option.value, { shouldValidate: true })
                    }
                    className={cn(
                      'flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-300',
                      selected
                        ? 'border-primary bg-primary/5 shadow-brand'
                        : 'border-border hover:-translate-y-0.5 hover:border-primary/40'
                    )}
                  >
                    <span
                      className={cn(
                        'grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors',
                        selected ? 'bg-gradient-to-br from-brand-500 to-brand-700 text-white' : 'bg-primary/10 text-primary'
                      )}
                    >
                      <option.icon className="h-5 w-5" />
                    </span>
                    <div className="flex-1">
                      <p className="font-semibold">{option.title}</p>
                      <p className="text-sm text-muted-foreground">{option.text}</p>
                    </div>
                    <span
                      className={cn(
                        'grid h-5 w-5 place-items-center rounded-full border-2 transition-colors',
                        selected ? 'border-primary bg-primary' : 'border-border'
                      )}
                    >
                      {selected && <CheckCircle2 className="h-3.5 w-3.5 text-white" />}
                    </span>
                  </button>
                );
              })}
            </div>
            )}

            {paymentMethod === 'online' && (
              <div className="mt-4 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-xs text-muted-foreground">
                <p className="font-semibold text-foreground">
                  Étape suivante : sélection du pays et de votre opérateur Mobile Money
                </p>
                <p className="mt-1">
                  En cliquant sur <strong>Effectuer le paiement</strong>, la fenêtre sécurisée
                  s’ouvrira pour choisir votre pays, votre opérateur et saisir votre numéro afin de
                  valider la transaction.
                </p>
              </div>
            )}

            {paymentMethod === 'mobile_money' && (
              <div className="animate-fade-down mt-6 space-y-4 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-5">
                <div>
                  <Label className="flex items-center gap-2 text-sm font-bold">
                    <Smartphone className="h-4 w-4 text-primary" />
                    Sélectionnez votre opérateur Mobile Money *
                  </Label>
                  <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {DIRECT_OPERATORS.map((op) => {
                      const active = mobileMoneyOperator === op.id;
                      return (
                        <button
                          key={op.id}
                          type="button"
                          onClick={() => setValue('mobileMoneyOperator', op.id)}
                          className={cn(
                            'rounded-xl border px-3 py-2.5 text-center text-xs font-bold transition-all',
                            active
                              ? 'border-primary bg-background text-primary shadow-sm ring-2 ring-primary/25'
                              : 'border-border bg-background/70 text-muted-foreground hover:border-primary/40 hover:text-foreground'
                          )}
                        >
                          <span
                            className={cn(
                              'mx-auto mb-1.5 block h-2 w-8 rounded-full bg-gradient-to-r',
                              op.accent
                            )}
                          />
                          {op.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <Label htmlFor="chk-mm-phone">Numéro Mobile Money pour la transaction *</Label>
                  <Input
                    id="chk-mm-phone"
                    className="mt-1.5 bg-background"
                    placeholder="Ex. 07 00 00 00 00"
                    {...register('mtnPhone')}
                  />
                  {errors.mtnPhone && (
                    <p className="mt-1 text-xs text-destructive">{errors.mtnPhone.message}</p>
                  )}
                </div>
              </div>
            )}

            <p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Paiement 100 % sécurisé. Après validation, votre billet PDF est immédiatement téléchargeable.
            </p>
          </Reveal>
        </div>

        <div className="lg:col-span-1">
          <Reveal delay={140} className="sticky top-24 rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
            <h2 className="text-lg font-bold">Votre commande</h2>

            <div className="no-scrollbar mt-5 max-h-64 space-y-3 overflow-auto pr-1">
              {items.map((item) => {
                const isTicket = isTicketLikeItem(item);
                return (
                  <div key={item.key || item.product || item.ticket} className="flex items-center gap-3 text-sm">
                    <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted">
                      {item.image ? (
                        <img src={assetUrl(item.image)} alt={item.name} className="h-full w-full object-cover" />
                      ) : isTicket ? (
                        <TicketIcon className="h-4 w-4 text-primary" />
                      ) : (
                        <ShoppingCart className="h-4 w-4 text-primary" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate font-medium leading-tight">{item.name}</p>
                        {isTicket ? (
                          <Badge variant="mint" className="px-1.5 py-0 text-[10px]">
                            Billet
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground">× {item.quantity}</p>
                    </div>
                    <span className="font-semibold">{formatPrice(item.price * item.quantity)}</span>
                  </div>
                );
              })}
            </div>

            <div className="my-5 border-t border-border" />

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Sous-total</span>
                <span className="font-semibold">{formatPrice(subtotal)}</span>
              </div>
              {!onlyTickets ? (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Livraison</span>
                  <span className="font-semibold text-emerald-600">
                    {SHIPPING_FEE === 0 ? 'Gratuite' : formatPrice(SHIPPING_FEE)}
                  </span>
                </div>
              ) : null}
            </div>

            <div className="my-3 border-t border-border" />

            <div className="flex items-center justify-between">
              <span className="font-bold">Total à payer</span>
              <span className="text-xl font-black text-primary">{formatPrice(total)}</span>
            </div>

            <Button
              size="lg"
              className="mt-6 w-full group"
              type="submit"
              disabled={submitting || configLoading || configError}
            >
              {submitting || configLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  {isCashOnDelivery ? 'Confirmer la commande' : 'Effectuer le paiement'}
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </>
              )}
            </Button>

            {!isAuthenticated ? (
              <p className="mt-3 rounded-xl border border-primary/20 bg-primary/5 px-3 py-2 text-center text-xs text-primary">
                Un compte client est requis avant le paiement : création/connexion rapide au clic.
              </p>
            ) : null}

            <p className="mt-4 text-center text-xs text-muted-foreground">
              En continuant, vous acceptez nos conditions de vente.
            </p>
          </Reveal>
        </div>
      </form>

      <AuthRequiredModal
        open={authModalOpen}
        initialValues={{
          fullName: pendingCheckoutData?.fullName || watch('fullName'),
          email: pendingCheckoutData?.email || watch('email'),
          phone: pendingCheckoutData?.phone || watch('phone'),
        }}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={async () => {
          setAuthModalOpen(false);
          if (pendingCheckoutData) {
            await submitOrder(pendingCheckoutData);
          }
        }}
      />
    </div>
  );
}
