import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Ticket as TicketIcon,
  Calendar,
  MapPin,
  Smartphone,
  ShoppingCart,
  Minus,
  Plus,
  CheckCircle2,
  Download,
  Mail,
  ShieldCheck,
  Loader2,
  Sparkles,
  FileText,
  Globe,
  Clock,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import Reveal from '@/components/Reveal';
import MobilePaymentOverlay from '@/components/MobilePaymentOverlay';
import AuthRequiredModal from '@/components/AuthRequiredModal';
import { downloadTicketPdf } from '@/lib/downloadTicketPdf';
import { assetUrl } from '@/lib/assetUrl';
import { cn, formatPrice, MOBILE_MONEY_OPERATORS } from '@/lib/utils';

const DIRECT_OPERATORS = MOBILE_MONEY_OPERATORS.filter((op) =>
  ['mtn', 'orange', 'moov', 'wave'].includes(op.id)
);

export default function TicketDetailPage() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const { addTicket } = useCart();
  const toast = useToast();

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [quantity, setQuantity] = useState(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [operator, setOperator] = useState('mtn');
  const [mobileMoneyPhone, setMobileMoneyPhone] = useState('');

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
  const [payChannel, setPayChannel] = useState('mobile_money'); // 'online' | 'sebpay' | 'mobile_money'

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [pendingOrder, setPendingOrder] = useState(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [purchased, setPurchased] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ticketRes, payRes] = await Promise.all([
        api.get(`/tickets/${id}`),
        api.get('/payments/config').catch(() => ({ data: { data: { inlineGateway: {}, sebpay: {} } } })),
      ]);
      const t = ticketRes.data.data.ticket;
      setTicket(t);
      const inline = payRes.data.data?.inlineGateway || {};
      const seb = payRes.data.data?.sebpay || {};
      setInlineConfig(inline);
      setSebpayConfig(seb);
      if (seb.enabled && seb.configured) {
        setPayChannel('sebpay');
      } else if (inline.enabled && inline.publicKey && inline.checkoutEndpoint) {
        setPayChannel('online');
      } else {
        setPayChannel('mobile_money');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!user) return;
    setFullName((prev) => prev || `${user.firstName || ''} ${user.lastName || ''}`.trim());
    setEmail((prev) => prev || user.email || '');
    setPhone((prev) => prev || user.phone || '');
    setMobileMoneyPhone((prev) => prev || user.phone || '');
  }, [user]);

  if (loading) {
    return (
      <div className="container py-16">
        <Skeleton className="h-6 w-48" />
        <div className="mt-6 grid gap-10 lg:grid-cols-2">
          <Skeleton className="aspect-[16/11] rounded-3xl" />
          <div className="space-y-4">
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-44 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="container py-24 text-center">
        <p className="font-semibold text-destructive">{error || 'Billet introuvable'}</p>
        <Button asChild variant="outline" className="mt-5">
          <Link to="/billetterie">
            <ArrowLeft className="mr-2 h-4 w-4" /> Retour à la billetterie
          </Link>
        </Button>
      </div>
    );
  }

  const soldOut = ticket.quantity <= 0;
  const maxQty = Math.max(1, Math.min(20, ticket.quantity || 1));
  const total = (ticket.price || 0) * quantity;
  const inlineActive = Boolean(
    inlineConfig.enabled && inlineConfig.publicKey && inlineConfig.checkoutEndpoint
  );
  const sebpayActive = Boolean(sebpayConfig.enabled && sebpayConfig.configured);

  const executePurchase = async (authUser = null) => {
    const buyerName =
      fullName.trim() ||
      (authUser ? `${authUser.firstName || ''} ${authUser.lastName || ''}`.trim() : '');
    const buyerEmail = email.trim() || authUser?.email || '';
    const buyerPhone = phone.trim() || mobileMoneyPhone.trim() || authUser?.phone || '';
    const mmPhone = mobileMoneyPhone.trim() || buyerPhone;

    const activeMethod =
      payChannel === 'sebpay' && sebpayActive
        ? 'sebpay'
        : payChannel === 'online' && inlineActive
          ? 'online'
          : 'mobile_money';

    setSubmitting(true);
    setFormError('');
    try {
      const res = await api.post(`/tickets/${ticket._id}/purchase`, {
        quantity,
        paymentMethod: activeMethod,
        mobileMoneyOperator: operator || activeMethod,
        mobileMoneyPhone: mmPhone,
        buyer: {
          fullName: buyerName,
          email: buyerEmail,
          phone: buyerPhone,
        },
      });

      const { ticketOrder, remainingQuantity } = res.data.data;
      setTicket((prev) =>
        prev && typeof remainingQuantity === 'number'
          ? { ...prev, quantity: remainingQuantity, soldCount: (prev.soldCount || 0) + quantity }
          : prev
      );

      if (activeMethod === 'sebpay') {
        const sessRes = await api.post('/payments/sebpay/session', {
          orderId: ticketOrder.ticketCode,
          origin: window.location.origin,
        });
        const checkoutUrl = sessRes.data.data?.checkoutUrl;
        if (!checkoutUrl) {
          throw new Error('URL de paiement SEBPAY introuvable.');
        }
        window.location.href = checkoutUrl;
        return;
      }

      if (activeMethod === 'online' || inlineActive) {
        setPendingOrder(ticketOrder);
        setPaymentModalOpen(true);
        return;
      }

      setFormError(
        'Aucune passerelle de paiement Mobile Money n’est activée. Contactez l’administrateur.'
      );
      toast.error('Paiement indisponible', 'Passerelle Mobile Money non configurée.');
    } catch (err) {
      setFormError(err.message);
      toast.error('Paiement impossible', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (soldOut) return;

    if (fullName.trim().length < 2) {
      setFormError('Veuillez saisir votre nom complet.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Veuillez saisir une adresse email valide pour recevoir votre billet PDF.');
      return;
    }
    const effectivePhone = (phone || mobileMoneyPhone).trim();
    if (effectivePhone.length < 6) {
      setFormError('Veuillez saisir votre numéro de téléphone.');
      return;
    }

    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }

    await executePurchase();
  };

  const handleDownloadPdf = async () => {
    if (!purchased?._id) return;
    setDownloadingPdf(true);
    try {
      await downloadTicketPdf(purchased._id, purchased.ticketCode);
      toast.success('Téléchargement démarré', `billet-${purchased.ticketCode}.pdf`);
    } catch (err) {
      toast.error('Téléchargement impossible', err.message);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="container py-10">
      <nav className="mb-8 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link to="/" className="transition-colors hover:text-primary">
          Accueil
        </Link>
        <span>/</span>
        <Link to="/billetterie" className="transition-colors hover:text-primary">
          Billetterie
        </Link>
        <span>/</span>
        <span className="font-medium text-foreground">{ticket.title}</span>
      </nav>

      <div className="grid items-start gap-10 lg:grid-cols-[0.95fr_1.05fr]">
        {/* Visuel & infos du concert */}
        <Reveal className="space-y-5">
          <div className="relative aspect-[16/11] overflow-hidden rounded-3xl border border-border/70 bg-muted shadow-soft">
            {ticket.image ? (
              <img
                src={assetUrl(ticket.image)}
                alt={ticket.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="grid h-full place-items-center bg-gradient-to-br from-brand-500/15 to-accent/25">
                <TicketIcon className="h-20 w-20 text-primary/70" />
              </div>
            )}
            <Badge className="absolute left-4 top-4 px-3 py-1 text-xs shadow-sm">
              {ticket.tier || 'Standard'}
            </Badge>
            <Badge
              variant={soldOut ? 'destructive' : 'mint'}
              className="absolute right-4 top-4 px-3 py-1 text-xs shadow-sm"
            >
              {soldOut ? 'Épuisé' : `${ticket.quantity} places restantes`}
            </Badge>
          </div>

          <div className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft space-y-4">
            {ticket.concertTitle ? (
              <p className="text-xs font-bold uppercase tracking-widest text-primary">
                {ticket.concertTitle}
              </p>
            ) : null}
            <h1 className="text-3xl font-black tracking-tight">{ticket.title}</h1>
            <p className="text-3xl font-black text-primary">{formatPrice(ticket.price)}</p>

            {(ticket.eventDate || ticket.venue) && (
              <div className="space-y-2 border-t border-border/70 pt-4 text-sm text-muted-foreground">
                {ticket.eventDate ? (
                  <p className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary" />
                    <span>{ticket.eventDate}</span>
                  </p>
                ) : null}
                {ticket.venue ? (
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span>{ticket.venue}</span>
                  </p>
                ) : null}
              </div>
            )}

            {ticket.description ? (
              <p className="border-t border-border/70 pt-4 text-sm leading-relaxed text-muted-foreground">
                {ticket.description}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs font-medium text-primary">
              <FileText className="h-4 w-4 shrink-0" />
              Billet officiel PDF envoyé immédiatement par e-mail et téléchargeable après paiement Mobile Money.
            </div>
          </div>
        </Reveal>

        {/* Panneau d'achat, attente paiement ou confirmation avec téléchargement PDF */}
        <Reveal delay={100} className="rounded-3xl border border-border/70 bg-card p-6 shadow-soft sm:p-8">
          {purchased ? (
            <div className="space-y-6">
              <div className="text-center">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-500/15 text-emerald-600">
                  <CheckCircle2 className="h-9 w-9" />
                </span>
                <h2 className="mt-4 text-2xl font-black tracking-tight">Paiement confirmé !</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Votre e-ticket PDF est prêt. Téléchargez-le immédiatement ci-dessous.
                </p>
              </div>

              <div className="rounded-2xl border border-primary/25 bg-gradient-to-br from-brand-50 via-background to-accent/20 p-5">
                <div className="flex items-center justify-between gap-2 border-b border-dashed border-primary/30 pb-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                      Code d’accès officiel
                    </p>
                    <p className="font-mono text-xl font-black text-primary">
                      {purchased.ticketCode}
                    </p>
                  </div>
                  <Badge variant="success">Payé</Badge>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Titulaire</p>
                    <p className="font-bold">{purchased.buyer?.fullName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Quantité</p>
                    <p className="font-bold">{purchased.quantity}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Montant payé</p>
                    <p className="font-black text-primary">{formatPrice(purchased.total)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Référence</p>
                    <p className="font-mono text-xs font-bold">
                      {purchased.sebpayTransactionId || purchased.paymentReference || purchased.ticketCode}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-300">
                <Mail className="h-4 w-4 shrink-0" />
                <span>
                  {purchased.emailSent
                    ? `Votre billet PDF a été envoyé immédiatement à ${purchased.buyer?.email}.`
                    : `Votre billet PDF est prêt pour ${purchased.buyer?.email} : téléchargez-le ci-dessous.`}
                </span>
              </div>

              <Button
                size="lg"
                className="w-full"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
              >
                {downloadingPdf ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Télécharger mon billet (PDF)
              </Button>

              <div className="flex flex-wrap gap-3">
                <Button asChild variant="outline" className="flex-1">
                  <Link to="/dashboard">Mon dashboard</Link>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => setPurchased(null)}
                >
                  Acheter d’autres places
                </Button>
              </div>
            </div>
          ) : pendingOrder && !paymentModalOpen ? (
            <div className="space-y-5 py-6 text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-500/15 text-amber-600">
                <Clock className="h-8 w-8" />
              </span>
              <h2 className="text-xl font-black">Paiement en attente</h2>
              <p className="text-sm text-muted-foreground">
                Votre réservation{' '}
                <span className="font-mono font-bold text-foreground">
                  {pendingOrder.ticketCode}
                </span>{' '}
                ({formatPrice(pendingOrder.total)}) attend votre règlement pour débloquer le
                téléchargement du billet PDF.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Button size="lg" onClick={() => setPaymentModalOpen(true)}>
                  <Smartphone className="h-4 w-4" />
                  Effectuer le paiement
                </Button>
                <Button variant="outline" size="lg" onClick={() => setPendingOrder(null)}>
                  Modifier
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <h2 className="text-xl font-black">Acheter ce billet par Mobile Money</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Remplissez vos informations puis cliquez sur <strong>Effectuer le paiement</strong> pour choisir votre pays et votre opérateur Mobile Money (paiement à la livraison indisponible pour la billetterie).
                </p>
              </div>

              {/* Quantité */}
              <div className="flex items-center justify-between rounded-2xl border border-border bg-muted/30 px-4 py-3">
                <div>
                  <p className="text-sm font-bold">Nombre de places</p>
                  <p className="text-xs text-muted-foreground">
                    {formatPrice(ticket.price)} / billet
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-9 w-9"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="w-8 text-center text-base font-black">{quantity}</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-9 w-9"
                    disabled={quantity >= maxQty || soldOut}
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Sélection passerelle si les deux sont activées */}
              {sebpayActive && inlineActive ? (
                <div className="space-y-2.5">
                  <Label>Choisissez votre mode de paiement Mobile Money</Label>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setPayChannel('sebpay')}
                      className={cn(
                        'flex items-center gap-3 rounded-2xl border p-4 text-left transition-all',
                        payChannel === 'sebpay'
                          ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                          : 'border-border hover:border-primary/40'
                      )}
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white">
                        <Globe className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-sm font-bold">Mobile Money via SEBPAY</p>
                        <p className="text-xs text-muted-foreground">
                          Choix du pays, opérateur et validation sécurisée.
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayChannel('online')}
                      className={cn(
                        'flex items-center gap-3 rounded-2xl border p-4 text-left transition-all',
                        payChannel === 'online'
                          ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                          : 'border-border hover:border-primary/40'
                      )}
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white">
                        <Globe className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-sm font-bold">Paiement Mobile Money (Multi-pays)</p>
                        <p className="text-xs text-muted-foreground">
                          Sélectionnez votre pays puis MTN, Orange, Moov, Wave…
                        </p>
                      </div>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Sélection opérateur Mobile Money (toujours visible sur la page) */}
              <div>
                <Label className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-primary" />
                  Opérateur Mobile Money *
                </Label>
                <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {DIRECT_OPERATORS.map((op) => {
                    const active = operator === op.id;
                    return (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => setOperator(op.id)}
                        className={cn(
                          'rounded-xl border px-3 py-2.5 text-center text-xs font-bold transition-all',
                          active
                            ? 'border-primary bg-primary/10 text-primary shadow-sm ring-2 ring-primary/20'
                            : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground'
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
                {inlineActive && payChannel !== 'sebpay' ? (
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    Au clic sur <strong>Effectuer le paiement</strong>, vous sélectionnerez votre pays puis validerez le débit sur votre téléphone.
                  </p>
                ) : null}
              </div>

              {/* Coordonnées acheteur */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="tck-fullname">Nom complet *</Label>
                  <Input
                    id="tck-fullname"
                    className="mt-1.5"
                    placeholder="Awa Traoré"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="tck-phone">
                    {sebpayActive || inlineActive ? 'Téléphone *' : 'Numéro Mobile Money *'}
                  </Label>
                  <Input
                    id="tck-phone"
                    className="mt-1.5"
                    placeholder="07 00 00 00 00"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setMobileMoneyPhone(e.target.value);
                    }}
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="tck-email">Email (réception immédiate du billet PDF) *</Label>
                  <Input
                    id="tck-email"
                    type="email"
                    className="mt-1.5"
                    placeholder="vous@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              {formError ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive">
                  {formError}
                </div>
              ) : null}

              <div className="flex items-center justify-between rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3">
                <span className="text-sm font-semibold">Total à payer</span>
                <span className="text-2xl font-black text-primary">{formatPrice(total)}</span>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  type="submit"
                  size="lg"
                  className="flex-1"
                  disabled={submitting || soldOut}
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      {soldOut ? 'Billet épuisé' : `Effectuer le paiement · ${formatPrice(total)}`}
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  disabled={soldOut}
                  onClick={() => addTicket(ticket, quantity)}
                >
                  <ShoppingCart className="h-4 w-4" />
                  Ajouter au panier
                </Button>
              </div>

              {!isAuthenticated ? (
                <p className="rounded-xl border border-primary/20 bg-primary/5 px-3 py-2 text-center text-xs text-primary">
                  Connexion ou création de compte requise au clic pour effectuer votre paiement et télécharger votre billet PDF.
                </p>
              ) : null}

              <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                Paiement Mobile Money uniquement — téléchargement PDF immédiat après validation.
              </p>
            </form>
          )}
        </Reveal>
      </div>

      {pendingOrder ? (
        <MobilePaymentOverlay
          open={paymentModalOpen}
          endpoint={inlineConfig.checkoutEndpoint}
          publicKey={inlineConfig.publicKey}
          amount={pendingOrder.total}
          currency={inlineConfig.currency || 'XOF'}
          usdRate={inlineConfig.usdRate || 575}
          customerEmail={email || pendingOrder.buyer?.email || user?.email || ''}
          orderId={pendingOrder.ticketCode}
          onSuccess={(result) => {
            setPaymentModalOpen(false);
            const confirmed = result?.record || { ...pendingOrder, paymentStatus: 'paid' };
            setPurchased(confirmed);
            setPendingOrder(null);
            toast.success('Paiement confirmé !', 'Votre billet PDF est prêt au téléchargement.');
          }}
          onClose={() => setPaymentModalOpen(false)}
          onError={(err) => {
            toast.error('Paiement non confirmé', err.message);
          }}
        />
      ) : null}

      <AuthRequiredModal
        open={authModalOpen}
        initialValues={{
          fullName,
          email,
          phone: phone || mobileMoneyPhone,
        }}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={async (authUser) => {
          setAuthModalOpen(false);
          await executePurchase(authUser);
        }}
      />
    </div>
  );
}
