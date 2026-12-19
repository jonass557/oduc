import { useEffect, useMemo, useState } from 'react';
import { Loader2, ShieldCheck, X, CheckCircle2 } from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';

/**
 * Fenêtre modale de paiement Mobile Money sécurisé (multi-pays & opérateurs).
 * Affiche immédiatement la fenêtre avec un indicateur de chargement, puis révèle
 * l'interface de sélection du pays et des opérateurs dès que l'iframe est prête.
 */
export default function MobilePaymentOverlay({
  open,
  endpoint = '',
  publicKey,
  amount,
  currency = 'XOF',
  orderId,
  redirectUrl,
  onReady,
  onSuccess,
  onClose,
  onError,
}) {
  const [iframeVisible, setIframeVisible] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const iframeSrc = useMemo(() => {
    if (!open || !publicKey || !orderId || !endpoint) return '';
    const params = new URLSearchParams({
      pk: publicKey,
      amount: String(amount ?? 0),
      currency: currency || 'XOF',
      order_id: orderId,
    });
    if (redirectUrl) {
      params.set('redirect_url', redirectUrl);
    }
    return `${endpoint}?${params.toString()}`;
  }, [open, endpoint, publicKey, amount, currency, orderId, redirectUrl]);

  const verifyOrder = async (reference = '') => {
    setVerifying(true);
    try {
      const res = await api.post('/payments/inline/verify', {
        orderId,
        reference,
      });
      const data = res.data.data;
      if (data?.paid) {
        onSuccess?.(data);
      } else {
        onError?.(new Error('Paiement non encore confirmé. Validez sur votre téléphone puis réessayez.'));
      }
    } catch (err) {
      onError?.(err);
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (!open) {
      setIframeVisible(false);
      setVerifying(false);
      return;
    }

    // Sécurité : afficher l'iframe même si le signal de disponibilité tarde
    const fallbackTimer = setTimeout(() => {
      setIframeVisible(true);
      onReady?.();
    }, 2200);

    const handleMessage = async (e) => {
      const raw = e.data;
      const msg =
        typeof raw === 'string'
          ? raw
          : raw?.event || raw?.type || raw?.status || '';
      const lower = String(msg).toLowerCase();
      const ref =
        typeof raw === 'object' && raw
          ? raw.reference || raw.transaction_id || raw.tx_ref || Object.values(raw).find((v) => typeof v === 'string' && v.startsWith('IKP-')) || ''
          : '';

      if (lower.endsWith('-ready') || lower === 'ready') {
        clearTimeout(fallbackTimer);
        setIframeVisible(true);
        onReady?.();
      } else if (lower.endsWith('-success') || lower === 'payment.success' || lower === 'success') {
        clearTimeout(fallbackTimer);
        await verifyOrder(ref);
      } else if (lower.endsWith('-close') || lower === 'close') {
        clearTimeout(fallbackTimer);
        onClose?.();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      clearTimeout(fallbackTimer);
      window.removeEventListener('message', handleMessage);
    };
  }, [open, orderId]);

  if (!open || !iframeSrc) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-5">
      <div className="relative flex h-[92vh] w-full max-w-[480px] flex-col overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xl">
        {/* En-tête neutre */}
        <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span>Paiement Mobile Money sécurisé</span>
          </div>
          <button
            type="button"
            onClick={() => onClose?.()}
            aria-label="Fermer la fenêtre de paiement"
            className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Zone iframe (sélection du pays, opérateur et validation du paiement) */}
        <div className="relative flex-1 bg-background">
          {!iframeVisible && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-card px-6 text-center">
              <Loader2 className="h-9 w-9 animate-spin text-primary" />
              <p className="text-sm font-bold">Chargement du tunnel de paiement…</p>
              <p className="text-xs text-muted-foreground">
                Sélectionnez ensuite votre pays et votre opérateur Mobile Money pour valider.
              </p>
            </div>
          )}

          {verifying && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-card/90 px-6 text-center backdrop-blur-sm">
              <Loader2 className="h-9 w-9 animate-spin text-primary" />
              <p className="text-sm font-bold">Vérification de votre paiement…</p>
              <p className="text-xs text-muted-foreground">
                Votre billet PDF sera prêt dans quelques instants.
              </p>
            </div>
          )}

          <iframe
            src={iframeSrc}
            onLoad={() => {
              setIframeVisible(true);
              onReady?.();
            }}
            allow="payment *; clipboard-write"
            title="Paiement Mobile Money sécurisé"
            className="h-full w-full border-none bg-transparent"
          />
        </div>

        {/* Barre inférieure de vérification manuelle si validé sur le téléphone */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30 px-4 py-2.5 text-xs">
          <span className="text-muted-foreground">Paiement validé sur votre téléphone ?</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={verifying}
            onClick={() => verifyOrder('')}
          >
            {verifying ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            )}
            Vérifier le paiement
          </Button>
        </div>
      </div>
    </div>
  );
}
