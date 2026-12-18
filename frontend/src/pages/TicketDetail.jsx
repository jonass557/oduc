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

  const [sebpayConfig, setSebpayConfig] = useState({ enabled: false, configured: false, currency: 'XOF' });
  const [payChannel, setPayChannel] = useState('mobile_money'); // 'mobile_money' | 'sebpay'

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [purchased, setPurchased] = useState(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ticketRes, payRes] = await Promise.all([
        api.get(`/tickets/${id}`),
        api.get('/payments/config').catch(() => ({ data: { data: { sebpay: {} } } })),
      ]);
      const t = ticketRes.data.data.ticket;
      setTicket(t);
      const seb = payRes.data.data?.sebpay || {};
      setSebpayConfig(seb);
      setPayChannel(seb.enabled && seb.configured ? 'sebpay' : 'mobile_money');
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
  const sebpayActive = Boolean(sebpayConfig.enabled && sebpayConfig.configured);

  const executePurchase = async (authUser = null) => {
    const buyerName =
      fullName.trim() ||
      (authUser ? `${authUser.firstName || ''} ${authUser.lastName || ''}`.trim() : '');
    const buyerEmail = email.trim() || authUser?.email || '';
    const mmPhone = mobileMoneyPhone.trim() || phone.trim() || authUser?.phone || '';
    const buyerPhone = phone.trim() || mmPhone;

    const useSebpay = payChannel === 'sebpay' && sebpayActive;

    setSubmitting(true);
    setFormError('');
    try {
      const res = await api.post(`/tickets/${ticket._id}/purchase`, {
        quantity,
        paymentMethod: useSebpay ? 'sebpay' : 'mobile_money',
        mobileMoneyOperator: operator,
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

      if (useSebpay) {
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

      setPurchased(ticketOrder);
      toast.success('Billet payé et généré !', `Code : ${ticketOrder.ticketCode}`);
    } catch (err) {
      setFormError(err.message);
      toast.error('Achat impossible', err.message);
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
    const effectivePhone = (mobileMoneyPhone || phone).trim();
    if (effectivePhone.length < 6) {
      setFormError('Veuillez saisir votre numéro Mobile Money.');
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

        {/* Panneau d'achat ou confirmation */}
        <Reveal delay={100} className="rounded-3xl border border-border/70 bg-card p-6 shadow-soft sm:p-8">
          {purchased ? (
            <div className="space-y-6">
              <div className="text-center">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-500/15 text-emerald-600">
                  <CheckCircle2 className="h-9 w-9" />
                </span>
                <h2 className="mt-4 text-2xl font-black tracking-tight">Billet payé et confirmé !</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Votre e-ticket PDF est prêt. Téléchargez-le ci-dessous dès maintenant.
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
                      {purchased.paymentReference || purchased.sebpayTransactionId || '—'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-300">
                <Mail className="h-4 w-4 shrink-0" />
                <span>
                  {purchased.emailSent
                    ? `Votre billet PDF a été envoyé immédiatement à ${purchased.buyer?.email}.`
                    : `Votre billet PDF est prêt pour ${purchased.buyer?.email} : utilisez le bouton de téléchargement ci-dessous.`}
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
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <h2 className="text-xl font-black">Acheter ce billet par Mobile Money</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Remplissez vos informations, choisissez votre opérateur et saisissez votre numéro pour valider le paiement (paiement à la livraison indisponible pour la billetterie).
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

              {/* Sélection passerelle si SEBPAY activé */}
              {sebpayActive ? (
                <div>
                  <Label className="mb-2 block">Mode de règlement Mobile Money</Label>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setPayChannel('sebpay')}
                      className={cn(
                        'rounded-xl border p-3 text-left text-xs transition-all',
                        payChannel === 'sebpay'
                          ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                          : 'border-border hover:border-primary/40'
                      )}
                    >
                      <p className="font-bold">SEBPAY (Paiement sécurisé)</p>
                      <p className="mt-0.5 text-muted-foreground">MTN, Moov, Orange, Wave via SEBPAY</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayChannel('mobile_money')}
                      className={cn(
                        'rounded-xl border p-3 text-left text-xs transition-all',
                        payChannel === 'mobile_money'
                          ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                          : 'border-border hover:border-primary/40'
                      )}
                    >
                      <p className="font-bold">Mobile Money Direct</p>
                      <p className="mt-0.5 text-muted-foreground">Sélection opérateur + numéro direct</p>
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Sélection Opérateur Mobile Money (toujours visible) */}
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
              </div>

              {/* Numéro Mobile Money + Coordonnées acheteur */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="tck-mm-phone">Numéro Mobile Money *</Label>
                  <Input
                    id="tck-mm-phone"
                    className="mt-1.5"
                    placeholder="07 00 00 00 00"
                    value={mobileMoneyPhone}
                    onChange={(e) => setMobileMoneyPhone(e.target.value)}
                    required
                  />
                </div>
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
                  <Label htmlFor="tck-email">Email (réception billet PDF) *</Label>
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
                <div>
                  <Label htmlFor="tck-phone">Téléphone de contact *</Label>
                  <Input
                    id="tck-phone"
                    className="mt-1.5"
                    placeholder="07 00 00 00 00"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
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
                      {soldOut
                        ? 'Billet épuisé'
                        : payChannel === 'sebpay' && sebpayActive
                          ? `Payer ${formatPrice(total)} avec SEBPAY`
                          : `Confirmer et payer ${formatPrice(total)}`}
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
                  Connexion ou création de compte requise au clic pour valider votre paiement et accéder à votre billet PDF.
                </p>
              ) : null}

              <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                Paiement Mobile Money requis — le paiement à la livraison n’est pas disponible pour les billets.
              </p>
            </form>
          )}
        </Reveal>
      </div>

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
