import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Ticket as TicketIcon,
  Smartphone,
  Minus,
  Plus,
  CheckCircle2,
  Loader2,
  Calendar,
  MapPin,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Clock,
} from 'lucide-react';
import api from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import IkeepayCheckoutOverlay from '@/components/IkeepayCheckoutOverlay';
import AuthRequiredModal from '@/components/AuthRequiredModal';
import { assetUrl } from '@/lib/assetUrl';
import { cn, formatPrice, MOBILE_MONEY_OPERATORS } from '@/lib/utils';

const DIRECT_OPERATORS = MOBILE_MONEY_OPERATORS.filter((op) => op.id !== 'ikeepay');

export default function TicketPurchaseModal({ ticket, onClose, onSuccess }) {
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [quantity, setQuantity] = useState(1);
  const [operator, setOperator] = useState('mtn');
  const [mobileMoneyPhone, setMobileMoneyPhone] = useState(user?.phone || '');
  const [fullName, setFullName] = useState(
    user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : ''
  );
  const [email, setEmail] = useState(user?.email || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [purchased, setPurchased] = useState(null);

  const [ikeepayConfig, setIkeepayConfig] = useState({ enabled: false, publicKey: '', currency: 'XOF' });
  const [sebpayConfig, setSebpayConfig] = useState({ enabled: false, configured: false, currency: 'XOF' });
  const [selectedGateway, setSelectedGateway] = useState('mobile_money');
  const [pendingTicketOrder, setPendingTicketOrder] = useState(null);
  const [ikeepayOpen, setIkeepayOpen] = useState(false);
  const [ikeepayLoading, setIkeepayLoading] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    api
      .get('/payments/config')
      .then((res) => {
        const ikp = res.data.data?.ikeepay || {};
        const seb = res.data.data?.sebpay || {};
        setIkeepayConfig(ikp);
        setSebpayConfig(seb);
        if (seb.enabled && seb.configured) {
          setSelectedGateway('sebpay');
        } else if (ikp.enabled && ikp.publicKey) {
          setSelectedGateway('ikeepay');
        } else {
          setSelectedGateway('mobile_money');
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!ticket) return;
    setQuantity(1);
    setOperator('mtn');
    setMobileMoneyPhone(user?.phone || '');
    setFullName(user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '');
    setEmail(user?.email || '');
    setError('');
    setPurchased(null);
    setPendingTicketOrder(null);
    setIkeepayOpen(false);
    setIkeepayLoading(false);
  }, [ticket, user]);

  useEffect(() => {
    if (!ticket) return;
    const onKey = (e) => {
      if (e.key === 'Escape' && !ikeepayOpen) onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ticket, ikeepayOpen, onClose]);

  if (!ticket) return null;

  const sebpayActive = Boolean(sebpayConfig.enabled && sebpayConfig.configured);
  const ikeepayActive = Boolean(ikeepayConfig.enabled && ikeepayConfig.publicKey);
  const useSebpay = selectedGateway === 'sebpay' && sebpayActive;
  const useIkeepay = selectedGateway === 'ikeepay' && ikeepayActive;
  const maxQty = Math.max(1, Math.min(20, ticket.quantity || 1));
  const total = (ticket.price || 0) * quantity;

  const executePurchase = async (authUser = null) => {
    const buyerName =
      fullName.trim() ||
      (authUser ? `${authUser.firstName || ''} ${authUser.lastName || ''}`.trim() : '');
    const buyerEmail = email.trim() || authUser?.email || '';
    const buyerPhone = mobileMoneyPhone.trim() || authUser?.phone || '';

    const activeMethod = useSebpay ? 'sebpay' : useIkeepay ? 'ikeepay' : 'mobile_money';
    const activeOperator = useSebpay ? 'sebpay' : useIkeepay ? 'ikeepay' : operator;

    setSubmitting(true);
    setError('');
    try {
      const res = await api.post(`/tickets/${ticket._id}/purchase`, {
        quantity,
        paymentMethod: activeMethod,
        mobileMoneyOperator: activeOperator,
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
        if (!checkoutUrl) {
          throw new Error('URL de paiement SEBPAY introuvable.');
        }
        window.location.href = checkoutUrl;
        return;
      }

      if (useIkeepay) {
        setPendingTicketOrder({ ticketOrder, remainingQuantity });
        setIkeepayLoading(true);
        setIkeepayOpen(true);
        return;
      }

      setPurchased(ticketOrder);
      toast.success('Ticket acheté !', `Code : ${ticketOrder.ticketCode}`);
      onSuccess?.(ticketOrder, remainingQuantity);
    } catch (err) {
      setError(err.message);
      toast.error('Achat impossible', err.message);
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
    if (mobileMoneyPhone.trim().length < 6) {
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
              <h3 className="mt-4 text-2xl font-black tracking-tight">
                Paiement confirmé !
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Votre e-ticket est prêt. Conservez votre code d’accès pour l’entrée au concert.
              </p>
            </div>

            <div className="mt-6 overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-br from-brand-50 via-background to-accent/20 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-primary/30 pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                    E-Ticket Concert
                  </p>
                  <p className="text-lg font-black">{purchased.ticketSnapshot?.title}</p>
                  {purchased.ticketSnapshot?.concertTitle ? (
                    <p className="text-xs text-muted-foreground">
                      {purchased.ticketSnapshot.concertTitle}
                    </p>
                  ) : null}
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
                  <p className="text-xs text-muted-foreground">Référence paiement</p>
                  <p className="font-mono text-xs font-bold">
                    {purchased.ikeepayRef || purchased.paymentReference || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Quantité</p>
                  <p className="font-bold">
                    {purchased.quantity} {purchased.quantity > 1 ? 'places' : 'place'}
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
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              {user ? (
                <Button asChild onClick={onClose}>
                  <Link to="/dashboard">
                    Voir dans mon dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <Button asChild variant="outline" onClick={onClose}>
                  <Link to="/connexion">Se connecter pour gérer mes tickets</Link>
                </Button>
              )}
              <Button variant="secondary" onClick={onClose}>
                Fermer
              </Button>
            </div>
          </div>
        ) : pendingTicketOrder ? (
          <div className="p-6 text-center sm:p-8">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-500/15 text-amber-600">
              <Clock className="h-8 w-8" />
            </span>
            <h3 className="mt-4 text-xl font-black">Paiement Ikeepay en attente</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Votre réservation{' '}
              <span className="font-mono font-bold text-foreground">
                {pendingTicketOrder.ticketOrder.ticketCode}
              </span>{' '}
              ({formatPrice(pendingTicketOrder.ticketOrder.total)}) est prête. Finalisez le
              paiement pour activer votre e-ticket.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button
                disabled={ikeepayLoading}
                onClick={() => {
                  setIkeepayLoading(true);
                  setIkeepayOpen(true);
                }}
              >
                {ikeepayLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Smartphone className="h-4 w-4" />
                )}
                Payer avec Ikeepay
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
                <h3 className="mt-1.5 text-xl font-black leading-tight">{ticket.title}</h3>
                <p className="mt-1 text-lg font-extrabold text-primary">
                  {formatPrice(ticket.price)}{' '}
                  <span className="text-xs font-normal text-muted-foreground">/ ticket</span>
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              <div className="flex items-center justify-between rounded-2xl border border-border/70 bg-muted/40 px-4 py-3">
                <div>
                  <p className="text-sm font-semibold">Nombre de tickets</p>
                  <p className="text-xs text-muted-foreground">Max {maxQty} par commande</p>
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

              {sebpayActive || ikeepayActive ? (
                <div className="space-y-2.5">
                  {sebpayActive && ikeepayActive ? (
                    <Label className="flex items-center gap-2">
                      <Smartphone className="h-4 w-4 text-primary" />
                      Passerelle de paiement *
                    </Label>
                  ) : null}
                  <div className={cn('grid gap-2.5', sebpayActive && ikeepayActive ? 'sm:grid-cols-2' : 'grid-cols-1')}>
                    {sebpayActive ? (
                      <button
                        type="button"
                        onClick={() => setSelectedGateway('sebpay')}
                        className={cn(
                          'flex items-center gap-3 rounded-2xl border p-4 text-left transition-all',
                          useSebpay
                            ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                            : 'border-border bg-background hover:border-primary/40'
                        )}
                      >
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white">
                          <Smartphone className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-sm font-bold">Mobile Money via SEBPAY</p>
                          <p className="text-xs text-muted-foreground">
                            MTN, Moov, Orange, Wave… redirection sécurisée SEBPAY.
                          </p>
                        </div>
                      </button>
                    ) : null}
                    {ikeepayActive ? (
                      <button
                        type="button"
                        onClick={() => setSelectedGateway('ikeepay')}
                        className={cn(
                          'flex items-center gap-3 rounded-2xl border p-4 text-left transition-all',
                          useIkeepay
                            ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                            : 'border-border bg-background hover:border-primary/40'
                        )}
                      >
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white">
                          <Smartphone className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-sm font-bold">Mobile Money via Ikeepay</p>
                          <p className="text-xs text-muted-foreground">
                            MTN MoMo, Orange, Moov, Wave… interface intégrée.
                          </p>
                        </div>
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : (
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
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="mm-phone">
                    {useSebpay || useIkeepay ? 'Téléphone *' : 'Numéro Mobile Money *'}
                  </Label>
                  <Input
                    id="mm-phone"
                    className="mt-1.5"
                    placeholder="07 00 00 00 00"
                    value={mobileMoneyPhone}
                    onChange={(e) => setMobileMoneyPhone(e.target.value)}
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
                  <Label htmlFor="mm-email">Email (pour recevoir le ticket) *</Label>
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

              <Button type="submit" size="lg" className="w-full" disabled={submitting || ikeepayLoading}>
                {submitting || ikeepayLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {useSebpay
                      ? `Confirmer et payer ${formatPrice(total)} avec SEBPAY`
                      : useIkeepay
                      ? `Confirmer et payer ${formatPrice(total)} avec Ikeepay`
                      : `Confirmer et payer ${formatPrice(total)} par Mobile Money`}
                  </>
                )}
              </Button>

              {!isAuthenticated ? (
                <p className="rounded-xl border border-primary/20 bg-primary/5 px-3 py-2 text-center text-xs text-primary">
                  Connexion ou création de compte requise pour confirmer et payer votre billet.
                </p>
              ) : null}

              <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                Paiement instantané · Code ticket généré immédiatement
              </p>
            </div>
          </form>
        )}
      </div>

      <AuthRequiredModal
        open={authModalOpen}
        initialValues={{ fullName, email, phone: mobileMoneyPhone }}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={async (authUser) => {
          setAuthModalOpen(false);
          await executePurchase(authUser);
        }}
      />

      {pendingTicketOrder ? (
        <IkeepayCheckoutOverlay
          open={ikeepayOpen}
          publicKey={ikeepayConfig.publicKey}
          amount={pendingTicketOrder.ticketOrder.total}
          currency={ikeepayConfig.currency || 'XOF'}
          orderId={pendingTicketOrder.ticketOrder.ticketCode}
          onReady={() => setIkeepayLoading(false)}
          onSuccess={(result) => {
            setIkeepayOpen(false);
            setIkeepayLoading(false);
            const paidOrder = result.record || {
              ...pendingTicketOrder.ticketOrder,
              paymentStatus: 'paid',
            };
            setPurchased(paidOrder);
            toast.success('Paiement validé !', `Code : ${paidOrder.ticketCode}`);
            onSuccess?.(paidOrder, pendingTicketOrder.remainingQuantity);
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
      ) : null}
    </div>
  );
}
