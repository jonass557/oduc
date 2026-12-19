import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Ticket as TicketIcon,
  Calendar,
  MapPin,
  Smartphone,
  CheckCircle2,
  Minus,
  Plus,
  Loader2,
  Sparkles,
  ArrowRight,
  Clock,
  Download,
  Mail,
  Globe,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuthRequiredModal from '@/components/AuthRequiredModal';
import MobilePaymentOverlay from '@/components/MobilePaymentOverlay';
import { downloadTicketPdf } from '@/lib/downloadTicketPdf';
import { assetUrl } from '@/lib/assetUrl';
import { cn, formatPrice } from '@/lib/utils';

export default function TicketPurchaseModal({ ticket, onClose, onSuccess }) {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [quantity, setQuantity] = useState(1);
  const [phone, setPhone] = useState(user?.phone || '');
  const [fullName, setFullName] = useState(
    user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : ''
  );
  const [email, setEmail] = useState(user?.email || '');
  const [submitting, setSubmitting] = useState(false);
  const [configLoading, setConfigLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [error, setError] = useState('');
  const [pendingTicketOrder, setPendingTicketOrder] = useState(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [purchased, setPurchased] = useState(null);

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
  const [selectedGateway, setSelectedGateway] = useState('online');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    setConfigLoading(true);
    api
      .get('/payments/config')
      .then((res) => {
        const inline = res.data.data?.inlineGateway || {};
        const seb = res.data.data?.sebpay || {};
        setInlineConfig(inline);
        setSebpayConfig(seb);
        if (seb.enabled && seb.configured) setSelectedGateway('sebpay');
        else setSelectedGateway('online');
      })
      .catch(() => {})
      .finally(() => setConfigLoading(false));
  }, []);

  useEffect(() => {
    if (!ticket) return;
    setQuantity(1);
    setPhone(user?.phone || '');
    setFullName(user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '');
    setEmail(user?.email || '');
    setError('');
    setPurchased(null);
    setPendingTicketOrder(null);
    setPaymentModalOpen(false);
  }, [ticket, user]);

  useEffect(() => {
    if (!ticket) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !paymentModalOpen) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ticket, paymentModalOpen, onClose]);

  if (!ticket) return null;

  const inlineActive = Boolean(
    inlineConfig.enabled && inlineConfig.publicKey && inlineConfig.checkoutEndpoint
  );
  const sebpayActive = Boolean(sebpayConfig.enabled && sebpayConfig.configured);
  const useSebpay = selectedGateway === 'sebpay' && sebpayActive;
  const maxQty = Math.max(1, Math.min(20, ticket.quantity || 1));
  const total = (ticket.price || 0) * quantity;

  const executePurchase = async (authUser = null) => {
    const buyerName =
      fullName.trim() ||
      (authUser ? `${authUser.firstName || ''} ${authUser.lastName || ''}`.trim() : '');
    const buyerEmail = email.trim() || authUser?.email || '';
    const buyerPhone = phone.trim() || authUser?.phone || '';

    if (!sebpayActive && !inlineActive) {
      setError('Aucune passerelle de paiement Mobile Money n’est activée.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const activeMethod = useSebpay ? 'sebpay' : 'online';
      const res = await api.post(`/tickets/${ticket._id}/purchase`, {
        quantity,
        paymentMethod: activeMethod,
        mobileMoneyOperator: activeMethod,
        mobileMoneyPhone: buyerPhone,
        buyer: {
          fullName: buyerName,
          email: buyerEmail,
          phone: buyerPhone,
        },
      });
      const { ticketOrder, remainingQuantity } = res.data.data;

      if (useSebpay) {
        const sessRes = await api.post('/payments/sebpay/session', {
          orderId: ticketOrder.ticketCode,
          origin: window.location.origin,
        });
        const checkoutUrl = sessRes.data.data?.checkoutUrl;
        if (!checkoutUrl) throw new Error('URL de paiement SEBPAY introuvable.');
        window.location.href = checkoutUrl;
        return;
      }

      setPendingTicketOrder({ ticketOrder, remainingQuantity });
      setPaymentModalOpen(true);
    } catch (err) {
      setError(err.message);
      toast.error('Paiement impossible', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Veuillez saisir votre nom complet.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Veuillez saisir une adresse email valide.');
      return;
    }
    if (phone.trim().length < 6) {
      setError('Veuillez saisir votre numéro de téléphone.');
      return;
    }

    if (!isAuthenticated) {
      setAuthModalOpen(true);
      return;
    }

    await executePurchase();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="animate-fade-in fixed inset-0 bg-brand-900/70 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="animate-scale-in relative z-10 max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-border/70 bg-card shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-4 top-4 z-20 grid h-9 w-9 place-items-center rounded-full bg-background/80 text-muted-foreground shadow-sm backdrop-blur transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        {purchased ? (
          <div className="p-6 sm:p-8">
            <div className="text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-500/15 text-emerald-600">
                <CheckCircle2 className="h-9 w-9" />
              </span>
              <h3 className="mt-4 text-2xl font-black tracking-tight">Paiement confirmé !</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Votre billet PDF est prêt. Téléchargez-le ci-dessous dès maintenant.
              </p>
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-br from-brand-50 via-background to-accent/20 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-primary/30 pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                    E-Ticket Concert
                  </p>
                  <p className="text-lg font-black">{purchased.ticketSnapshot?.title}</p>
                </div>
                <Badge variant="default">{purchased.ticketSnapshot?.tier || 'Standard'}</Badge>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Code du ticket</p>
                  <p className="font-mono text-base font-black text-primary">
                    {purchased.ticketCode}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Montant payé</p>
                  <p className="font-black text-primary">{formatPrice(purchased.total)}</p>
                </div>
              </div>
              {(purchased.ticketSnapshot?.eventDate || purchased.ticketSnapshot?.venue) && (
                <div className="mt-4 flex flex-wrap gap-4 border-t border-dashed border-primary/30 pt-3 text-xs text-muted-foreground">
                  {purchased.ticketSnapshot?.eventDate ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      {purchased.ticketSnapshot.eventDate}
                    </span>
                  ) : null}
                  {purchased.ticketSnapshot?.venue ? (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      {purchased.ticketSnapshot.venue}
                    </span>
                  ) : null}
                </div>
              )}
              <div className="mt-4 flex items-center gap-2 border-t border-dashed border-primary/30 pt-3 text-xs text-muted-foreground">
                <Mail className="h-3.5 w-3.5 text-primary" />
                {purchased.emailSent
                  ? `Billet PDF envoyé par email à ${purchased.buyer?.email}.`
                  : 'Téléchargez votre billet PDF ci-dessous.'}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <Button
                disabled={downloadingPdf}
                onClick={async () => {
                  setDownloadingPdf(true);
                  try {
                    await downloadTicketPdf(purchased._id, purchased.ticketCode);
                    toast.success('Téléchargement démarré');
                  } catch (err) {
                    toast.error('Téléchargement impossible', err.message);
                  } finally {
                    setDownloadingPdf(false);
                  }
                }}
              >
                {downloadingPdf ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Télécharger mon billet (PDF)
              </Button>
              {user ? (
                <Button asChild variant="outline" onClick={onClose}>
                  <Link to="/dashboard">
                    Mon dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : null}
            </div>
          </div>
        ) : pendingTicketOrder ? (
          <div className="p-6 text-center sm:p-8">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-500/15 text-amber-600">
              <Clock className="h-8 w-8" />
            </span>
            <h3 className="mt-4 text-xl font-black">Paiement en attente</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Votre réservation{' '}
              <span className="font-mono font-bold text-foreground">
                {pendingTicketOrder.ticketOrder.ticketCode}
              </span>{' '}
              ({formatPrice(pendingTicketOrder.ticketOrder.total)}) est prête. Cliquez ci-dessous
              pour effectuer le paiement Mobile Money.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button onClick={() => setPaymentModalOpen(true)}>
                <Smartphone className="h-4 w-4" />
                Effectuer le paiement
              </Button>
              <Button variant="outline" onClick={onClose}>
                Fermer
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 sm:p-8">
            <div className="flex items-start gap-4 pr-8">
              <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border bg-muted">
                {ticket.image ? (
                  <img
                    src={assetUrl(ticket.image)}
                    alt={ticket.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <TicketIcon className="h-8 w-8 text-primary" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="mint">{ticket.tier || 'Standard'}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {ticket.quantity} {ticket.quantity > 1 ? 'places disponibles' : 'place disponible'}
                  </span>
                </div>
                <h3 className="mt-1.5 text-xl font-black leading-snug">{ticket.title}</h3>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              <div className="flex items-center justify-between rounded-2xl border border-border bg-muted/30 px-4 py-3">
                <div>
                  <p className="text-sm font-bold">Nombre de billets</p>
                  <p className="text-xs text-muted-foreground">
                    {formatPrice(ticket.price)} / place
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
                    disabled={quantity >= maxQty}
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {sebpayActive && inlineActive ? (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setSelectedGateway('sebpay')}
                    className={cn(
                      'rounded-xl border p-3 text-left text-xs transition-all',
                      useSebpay
                        ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                        : 'border-border hover:border-primary/40'
                    )}
                  >
                    <p className="font-bold">SEBPAY (Multi-pays)</p>
                    <p className="text-muted-foreground">Validation sécurisée SEBPAY</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedGateway('online')}
                    className={cn(
                      'rounded-xl border p-3 text-left text-xs transition-all',
                      !useSebpay
                        ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                        : 'border-border hover:border-primary/40'
                    )}
                  >
                    <p className="font-bold">Mobile Money (Multi-pays)</p>
                    <p className="text-muted-foreground">Sélection pays + opérateur</p>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3 rounded-2xl border border-primary/25 bg-primary/5 p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white">
                    <Globe className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold">Paiement Mobile Money (Multi-pays)</p>
                    <p className="text-xs text-muted-foreground">
                      Choisissez votre pays puis MTN, Orange, Moov, Wave… dans la fenêtre sécurisée.
                    </p>
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="mm-phone">Téléphone *</Label>
                  <Input
                    id="mm-phone"
                    className="mt-1.5"
                    placeholder="07 00 00 00 00"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="mm-name">Nom complet *</Label>
                  <Input
                    id="mm-name"
                    className="mt-1.5"
                    placeholder="Awa Traoré"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="mm-email">Email (pour recevoir le ticket PDF) *</Label>
                  <Input
                    id="mm-email"
                    type="email"
                    className="mt-1.5"
                    placeholder="vous@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              {error ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs font-medium text-destructive">
                  {error}
                </div>
              ) : null}

              <div className="flex items-center justify-between rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3">
                <span className="text-sm font-semibold">Total à payer</span>
                <span className="text-2xl font-black text-primary">{formatPrice(total)}</span>
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={submitting || configLoading}
              >
                {submitting || configLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Effectuer le paiement · {formatPrice(total)}
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </div>

      {pendingTicketOrder ? (
        <MobilePaymentOverlay
          open={paymentModalOpen}
          endpoint={inlineConfig.checkoutEndpoint}
          publicKey={inlineConfig.publicKey}
          amount={pendingTicketOrder.ticketOrder.total}
          currency={inlineConfig.currency || 'XOF'}
          usdRate={inlineConfig.usdRate || 575}
          customerEmail={email || pendingTicketOrder.ticketOrder.buyer?.email || user?.email || ''}
          orderId={pendingTicketOrder.ticketOrder.ticketCode}
          onSuccess={(result) => {
            setPaymentModalOpen(false);
            const confirmed = result?.record || {
              ...pendingTicketOrder.ticketOrder,
              paymentStatus: 'paid',
            };
            setPurchased(confirmed);
            setPendingTicketOrder(null);
            toast.success('Paiement confirmé !', `Code : ${confirmed.ticketCode}`);
            onSuccess?.(confirmed, pendingTicketOrder.remainingQuantity);
          }}
          onClose={() => setPaymentModalOpen(false)}
          onError={(err) => {
            toast.error('Paiement non confirmé', err.message);
          }}
        />
      ) : null}

      <AuthRequiredModal
        open={authModalOpen}
        initialValues={{ fullName, email, phone }}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={async (authUser) => {
          setAuthModalOpen(false);
          await executePurchase(authUser);
        }}
      />
    </div>
  );
}
