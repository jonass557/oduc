import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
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
  Clock,
} from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/toast';
import api from '@/lib/api';
import { assetUrl } from '@/lib/assetUrl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import Reveal from '@/components/Reveal';
import IkeepayCheckoutOverlay from '@/components/IkeepayCheckoutOverlay';
import AuthRequiredModal from '@/components/AuthRequiredModal';
import { cn, formatPrice } from '@/lib/utils';

const checkoutSchema = z.object({
  fullName: z.string().min(2, 'Nom complet requis'),
  email: z.string().email('Email invalide'),
  phone: z.string().min(6, 'Numéro de téléphone requis'),
  address: z.string().min(5, 'Adresse requise'),
  city: z.string().optional(),
  notes: z.string().max(1000).optional(),
  paymentMethod: z.enum(['sebpay', 'ikeepay', 'mobile_money', 'cash_on_delivery']),
  mtnPhone: z.string().optional(),
});

const SHIPPING_FEE = 0;

const STEPS = [
  { label: 'Panier', icon: ShoppingCart, done: true },
  { label: 'Livraison & paiement', icon: Truck, active: true },
  { label: 'Confirmation', icon: CheckCircle2 },
];

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);
  const [ikeepayConfig, setIkeepayConfig] = useState({ enabled: false, publicKey: '', currency: 'XOF' });
  const [sebpayConfig, setSebpayConfig] = useState({ enabled: false, configured: false, currency: 'XOF' });
  const [pendingIkeepayOrder, setPendingIkeepayOrder] = useState(null);
  const [ikeepayOpen, setIkeepayOpen] = useState(false);
  const [ikeepayLoading, setIkeepayLoading] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingCheckoutData, setPendingCheckoutData] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: user ? `${user.firstName} ${user.lastName}`.trim() : '',
      email: user?.email || '',
      phone: user?.phone || '',
      paymentMethod: 'mobile_money',
    },
  });

  useEffect(() => {
    api
      .get('/payments/config')
      .then((res) => {
        const ikp = res.data.data?.ikeepay || {};
        const seb = res.data.data?.sebpay || {};
        setIkeepayConfig(ikp);
        setSebpayConfig(seb);
        if (seb.enabled && seb.configured) {
          setValue('paymentMethod', 'sebpay');
        } else if (ikp.enabled && ikp.publicKey) {
          setValue('paymentMethod', 'ikeepay');
        }
      })
      .catch(() => {});
  }, [setValue]);

  const paymentMethod = watch('paymentMethod');

  if (items.length === 0 && !done && !pendingIkeepayOrder) {
    return (
      <div className="container py-24">
        <Reveal className="mx-auto max-w-md rounded-3xl border border-border/70 bg-card p-12 text-center shadow-soft">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 text-primary">
            <ShoppingCart className="h-8 w-8" />
          </span>
          <h1 className="mt-6 text-2xl font-black">Votre panier est vide</h1>
          <p className="mt-2 text-muted-foreground">Ajoutez des produits avant de commander.</p>
          <Button asChild size="lg" className="mt-7">
            <Link to="/boutique">Voir la boutique</Link>
          </Button>
        </Reveal>
      </div>
    );
  }

  if (pendingIkeepayOrder && !done) {
    return (
      <div className="container py-24">
        <Reveal className="mx-auto max-w-lg rounded-3xl border border-amber-500/25 bg-card p-10 text-center shadow-soft">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-500/15 text-amber-600">
            <Clock className="h-8 w-8" />
          </span>
          <h1 className="mt-6 text-2xl font-black">Paiement Ikeepay en attente</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Votre commande <span className="font-bold text-foreground">{pendingIkeepayOrder.orderNumber}</span>{' '}
            d’un montant de <span className="font-bold text-primary">{formatPrice(pendingIkeepayOrder.total)}</span>{' '}
            est enregistrée. Finalisez le paiement pour la confirmer.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button
              size="lg"
              disabled={ikeepayLoading}
              onClick={() => {
                setIkeepayLoading(true);
                setIkeepayOpen(true);
              }}
            >
              {ikeepayLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Smartphone className="h-4 w-4" />}
              Finaliser le paiement Ikeepay
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/mes-commandes">Mes commandes</Link>
            </Button>
          </div>
        </Reveal>

        <IkeepayCheckoutOverlay
          open={ikeepayOpen}
          publicKey={ikeepayConfig.publicKey}
          amount={pendingIkeepayOrder.total}
          currency={ikeepayConfig.currency || 'XOF'}
          orderId={pendingIkeepayOrder.orderNumber}
          onReady={() => setIkeepayLoading(false)}
          onSuccess={(result) => {
            setIkeepayOpen(false);
            setIkeepayLoading(false);
            clearCart();
            setDone(result.record || { ...pendingIkeepayOrder, paymentStatus: 'paid' });
            setPendingIkeepayOrder(null);
            toast.success('Paiement validé !', `Commande ${pendingIkeepayOrder.orderNumber}`);
          }}
          onClose={() => {
            setIkeepayOpen(false);
            setIkeepayLoading(false);
          }}
          onError={(err) => {
            setIkeepayOpen(false);
            setIkeepayLoading(false);
            toast.error('Vérification échouée', err.message);
          }}
        />
      </div>
    );
  }

  if (done) {
    return (
      <div className="container py-24">
        <Reveal className="mx-auto max-w-lg rounded-3xl border border-primary/20 bg-gradient-to-br from-brand-50 via-background to-accent/20 p-12 text-center shadow-soft">
          <span className="animate-pulse-ring mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white">
            <PartyPopper className="h-9 w-9" />
          </span>
          <h1 className="mt-6 text-3xl font-black tracking-tight">Commande confirmée !</h1>
          <p className="mx-auto mt-3 max-w-md text-muted-foreground">
            Votre commande{' '}
            <span className="font-bold text-foreground">{done.orderNumber}</span> a bien été
            enregistrée. Nous vous contactons rapidement pour la livraison.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="group">
              <Link to="/boutique">
                Continuer mes achats
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/mes-commandes">Voir mes commandes</Link>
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
      const payload = {
        customer: {
          fullName: data.fullName,
          email: data.email,
          phone: data.phone,
          address: data.address,
          city: data.city || '',
          notes: data.notes || '',
        },
        items: items.map((i) => ({
          product: i.product,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          image: i.image,
        })),
        shippingFee: SHIPPING_FEE,
        paymentMethod: data.paymentMethod,
        mtnPhone: data.paymentMethod === 'mobile_money' ? data.mtnPhone || data.phone : '',
      };
      const res = await api.post('/orders', payload);
      const createdOrder = res.data.data.order;

      if (data.paymentMethod === 'sebpay') {
        const sessRes = await api.post('/payments/sebpay/session', {
          orderId: createdOrder.orderNumber,
          origin: window.location.origin,
        });
        const checkoutUrl = sessRes.data.data?.checkoutUrl;
        if (!checkoutUrl) {
          throw new Error('URL de paiement SEBPAY introuvable.');
        }
        window.location.href = checkoutUrl;
        return;
      }

      if (data.paymentMethod === 'ikeepay') {
        setPendingIkeepayOrder(createdOrder);
        setIkeepayLoading(true);
        setIkeepayOpen(true);
        return;
      }

      clearCart();
      setDone(createdOrder);
      toast.success('Commande passée !', `Commande ${createdOrder.orderNumber}`);
    } catch (err) {
      toast.error('Échec de la commande', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmit = async (data) => {
    if (!isAuthenticated) {
      setPendingCheckoutData(data);
      setAuthModalOpen(true);
      return;
    }
    await submitOrder(data);
  };

  const hasOnlineGateway =
    (sebpayConfig.enabled && sebpayConfig.configured) ||
    (ikeepayConfig.enabled && ikeepayConfig.publicKey);

  const paymentOptions = [
    ...(sebpayConfig.enabled && sebpayConfig.configured
      ? [
          {
            value: 'sebpay',
            icon: Smartphone,
            title: 'SEBPAY (Mobile Money & Paiement en ligne)',
            text: 'MTN, Moov, Orange, Wave… redirection sécurisée SEBPAY',
          },
        ]
      : []),
    ...(ikeepayConfig.enabled && ikeepayConfig.publicKey
      ? [
          {
            value: 'ikeepay',
            icon: Smartphone,
            title: 'Ikeepay (Mobile Money & Paiement en ligne)',
            text: 'MTN, Orange Money, Moov, Wave… paiement sécurisé instantané',
          },
        ]
      : []),
    ...(!hasOnlineGateway
      ? [
          {
            value: 'mobile_money',
            icon: Smartphone,
            title: 'Mobile Money',
            text: 'Orange Money, MTN, Moov…',
          },
        ]
      : []),
    {
      value: 'cash_on_delivery',
      icon: Banknote,
      title: 'Paiement à la livraison',
      text: 'Payez en espèces à la réception',
    },
  ];

  return (
    <div className="container py-12">
      <Button asChild variant="ghost" size="sm" className="-ml-3 mb-6 text-muted-foreground">
        <Link to="/panier">
          <ArrowLeft className="mr-2 h-4 w-4" /> Retour au panier
        </Link>
      </Button>

      <h1 className="text-3xl font-black tracking-tight">Finaliser la commande</h1>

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
                <Truck className="h-5 w-5" />
              </span>
              <h2 className="text-lg font-bold">Informations de livraison</h2>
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
                <Label>Email *</Label>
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
            </div>
          </Reveal>

          <Reveal delay={100} className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                <CreditCard className="h-5 w-5" />
              </span>
              <h2 className="text-lg font-bold">Mode de paiement</h2>
            </div>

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

            {paymentMethod === 'mobile_money' && (
              <div className="animate-fade-down mt-5">
                <Label>Numéro Mobile Money *</Label>
                <Input className="mt-1.5" placeholder="07 00 00 00 00" {...register('mtnPhone')} />
              </div>
            )}

            <p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Vos informations sont utilisées uniquement pour traiter votre commande.
            </p>
          </Reveal>
        </div>

        <div className="lg:col-span-1">
          <Reveal delay={140} className="sticky top-24 rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
            <h2 className="text-lg font-bold">Votre commande</h2>

            <div className="no-scrollbar mt-5 max-h-64 space-y-3 overflow-auto pr-1">
              {items.map((item) => (
                <div key={item.product} className="flex items-center gap-3 text-sm">
                  <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted">
                    {item.image ? (
                      <img src={assetUrl(item.image)} alt={item.name} className="h-full w-full object-cover" />
                    ) : (
                      <ShoppingCart className="h-4 w-4 text-primary" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium leading-tight">{item.name}</p>
                    <p className="text-xs text-muted-foreground">× {item.quantity}</p>
                  </div>
                  <span className="font-semibold">{formatPrice(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="my-5 border-t border-border" />

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Sous-total</span>
                <span className="font-semibold">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Livraison</span>
                <span className="font-semibold text-emerald-600">
                  {SHIPPING_FEE === 0 ? 'Gratuite' : formatPrice(SHIPPING_FEE)}
                </span>
              </div>
            </div>

            <div className="my-3 border-t border-border" />

            <div className="flex items-center justify-between">
              <span className="font-bold">Total</span>
              <span className="text-xl font-black text-primary">{formatPrice(total)}</span>
            </div>

            <Button size="lg" className="mt-6 w-full group" type="submit" disabled={submitting}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  Confirmer la commande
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
              En confirmant, vous acceptez nos conditions de vente.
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
