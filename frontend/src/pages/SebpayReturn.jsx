import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Loader2,
  ArrowRight,
  Smartphone,
  Calendar,
  MapPin,
  AlertCircle,
  Download,
  Mail,
} from 'lucide-react';
import api from '@/lib/api';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/components/ui/toast';
import { downloadTicketPdf } from '@/lib/downloadTicketPdf';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Reveal from '@/components/Reveal';
import { formatPrice } from '@/lib/utils';

export default function SebpayReturnPage() {
  const [searchParams] = useSearchParams();
  const { clearCart } = useCart();
  const toast = useToast();

  const checkoutSessionId = searchParams.get('checkout_session_id') || '';
  const orderId = searchParams.get('order_id') || '';
  const cancelled = searchParams.get('cancelled') === '1';

  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [pollCount, setPollCount] = useState(0);

  const verify = useCallback(async ({ silent = false } = {}) => {
    if (!checkoutSessionId && !orderId) {
      setError('Référence de paiement introuvable.');
      setLoading(false);
      return;
    }

    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await api.post('/payments/sebpay/verify', {
        checkoutSessionId,
        orderId,
      });
      const data = res.data.data;
      setResult(data);
      if (data.paid) {
        clearCart();
      }
    } catch (err) {
      if (!silent) setError(err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [checkoutSessionId, orderId, clearCart]);

  useEffect(() => {
    verify();
  }, [verify]);

  useEffect(() => {
    if (
      cancelled ||
      loading ||
      !result ||
      result.paid ||
      ['rejected', 'failed', 'expired', 'cancelled'].includes(String(result.status || '').toLowerCase()) ||
      pollCount >= 5
    ) {
      return;
    }
    const timer = setTimeout(() => {
      setPollCount((c) => c + 1);
      verify({ silent: true });
    }, 2500);
    return () => clearTimeout(timer);
  }, [cancelled, loading, result, pollCount, verify]);

  const handleRetry = async () => {
    if (!orderId) return;
    setRetrying(true);
    try {
      const res = await api.post('/payments/sebpay/session', {
        orderId,
        origin: window.location.origin,
      });
      window.location.href = res.data.data.checkoutUrl;
    } catch (err) {
      toast.error('Impossible de relancer le paiement', err.message);
      setRetrying(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-24 text-center">
        <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />
        <h1 className="mt-4 text-2xl font-black">Vérification du paiement SEBPAY…</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Merci de patienter pendant que nous confirmons la transaction auprès de SEBPAY.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-24">
        <Reveal className="mx-auto max-w-lg rounded-3xl border border-destructive/30 bg-card p-10 text-center shadow-soft">
          <AlertCircle className="mx-auto h-12 w-12 text-destructive" />
          <h1 className="mt-4 text-2xl font-black">Vérification impossible</h1>
          <p className="mt-2 text-sm text-muted-foreground">{error}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button onClick={verify}>Réessayer la vérification</Button>
            <Button asChild variant="outline">
              <Link to="/dashboard">Mon dashboard</Link>
            </Button>
          </div>
        </Reveal>
      </div>
    );
  }

  if (result?.paid) {
    const isTicket = result.type === 'ticket';
    const record = result.record;

    return (
      <div className="container py-20">
        <Reveal className="mx-auto max-w-lg rounded-3xl border border-primary/20 bg-gradient-to-br from-brand-50 via-background to-accent/20 p-8 shadow-soft sm:p-10">
          <div className="text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-500/15 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </span>
            <h1 className="mt-4 text-2xl font-black tracking-tight sm:text-3xl">
              Paiement SEBPAY confirmé !
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {isTicket
                ? 'Votre e-ticket est activé et prêt pour l’événement.'
                : `Votre commande ${record?.orderNumber || orderId} a bien été payée et confirmée.`}
            </p>
          </div>

          {isTicket && record ? (
            <div className="mt-6 rounded-2xl border border-primary/25 bg-card p-5">
              <div className="flex items-center justify-between gap-2 border-b border-dashed border-border pb-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                    E-Ticket Concert
                  </p>
                  <p className="text-lg font-black">{record.ticketSnapshot?.title}</p>
                </div>
                <Badge>{record.ticketSnapshot?.tier || 'Pass'}</Badge>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Code du ticket</p>
                  <p className="font-mono font-black text-primary">{record.ticketCode}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Transaction SEBPAY</p>
                  <p className="font-mono text-xs font-bold">
                    {record.sebpayTransactionId || record.sebpaySessionId || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Quantité</p>
                  <p className="font-bold">{record.quantity}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Montant payé</p>
                  <p className="font-black text-primary">{formatPrice(record.total)}</p>
                </div>
              </div>
              {(record.ticketSnapshot?.eventDate || record.ticketSnapshot?.venue) && (
                <div className="mt-4 flex flex-wrap gap-4 border-t border-dashed border-border pt-3 text-xs text-muted-foreground">
                  {record.ticketSnapshot?.eventDate ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      {record.ticketSnapshot.eventDate}
                    </span>
                  ) : null}
                  {record.ticketSnapshot?.venue ? (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      {record.ticketSnapshot.venue}
                    </span>
                  ) : null}
                </div>
              )}

              <div className="mt-4 space-y-3 border-t border-dashed border-border pt-4">
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Mail className="h-3.5 w-3.5 text-primary" />
                  {record.emailSent
                    ? `Billet PDF envoyé à ${record.buyer?.email}.`
                    : 'Votre billet PDF est prêt au téléchargement immédiat.'}
                </p>
                <Button
                  className="w-full"
                  disabled={downloadingPdf}
                  onClick={async () => {
                    setDownloadingPdf(true);
                    try {
                      await downloadTicketPdf(record._id, record.ticketCode);
                      toast.success('Téléchargement démarré', `billet-${record.ticketCode}.pdf`);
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
              </div>
            </div>
          ) : null}

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg">
              <Link to="/mes-ordres">
                Voir mes ordres
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/">Retour à l’accueil</Link>
            </Button>
          </div>
        </Reveal>
      </div>
    );
  }

  return (
    <div className="container py-20">
      <Reveal className="mx-auto max-w-lg rounded-3xl border border-amber-500/25 bg-card p-10 text-center shadow-soft">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-500/15 text-amber-600">
          <Clock className="h-8 w-8" />
        </span>
        <h1 className="mt-5 text-2xl font-black">
          {cancelled ? 'Paiement SEBPAY annulé' : 'Paiement SEBPAY en attente'}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          La transaction <span className="font-mono font-bold">{orderId}</span> n’est pas encore
          validée (statut : {result?.status || 'en attente'}).
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {orderId ? (
            <Button size="lg" disabled={retrying} onClick={handleRetry}>
              {retrying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Smartphone className="h-4 w-4" />}
              Relancer le paiement SEBPAY
            </Button>
          ) : null}
          <Button size="lg" variant="outline" onClick={verify}>
            Vérifier à nouveau
          </Button>
        </div>
      </Reveal>
    </div>
  );
}
