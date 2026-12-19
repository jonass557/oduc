import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, ShieldCheck, X, CheckCircle2 } from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';

/**
 * Tunnel de paiement Mobile Money intégré (iframe sécurisée multi-pays & opérateurs).
 * Suit la structure officielle d'initialisation (pk, amount, currency, order_id)
 * et vérifie strictement les signaux postMessage provenant de l'origine du tunnel
 * avant d'interroger le serveur (/api/payments/inline/verify).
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
  const [iframeReady, setIframeReady] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const callbacksRef = useRef({ onReady, onSuccess, onClose, onError });
  callbacksRef.current = { onReady, onSuccess, onClose, onError };

  const expectedOrigin = useMemo(() => {
    try {
      return endpoint ? new URL(endpoint).origin : '';
    } catch {
      return '';
    }
  }, [endpoint]);

  const iframeSrc = useMemo(() => {
    if (!open || !publicKey || !orderId || !endpoint) return '';
    const params = new URLSearchParams({
      pk: String(publicKey).trim(),
      amount: String(Math.round(Number(amount ?? 0))),
      currency: String(currency || 'XOF').trim().toUpperCase(),
      order_id: String(orderId).trim(),
    });
    if (redirectUrl) {
      params.set('redirect_url', redirectUrl);
    }
    return `${endpoint}?${params.toString()}`;
  }, [open, endpoint, publicKey, amount, currency, orderId, redirectUrl]);

  const verifyOrder = useCallback(
    async (reference = '') => {
      if (!orderId) return;
      setVerifying(true);
      try {
        const res = await api.post('/payments/inline/verify', {
          orderId,
          reference,
        });
        const data = res.data.data;
        if (data?.paid) {
          callbacksRef.current.onSuccess?.(data);
        } else {
          callbacksRef.current.onError?.(
            new Error(
              'Paiement non encore confirmé. Validez la demande de débit sur votre téléphone (MTN / Orange / Moov / Wave) puis réessayez.'
            )
          );
        }
      } catch (err) {
        callbacksRef.current.onError?.(err);
      } finally {
        setVerifying(false);
      }
    },
    [orderId]
  );

  useEffect(() => {
    if (!open) {
      setIframeReady(false);
      setVerifying(false);
      return;
    }

    const fallbackTimer = setTimeout(() => {
      setIframeReady(true);
      callbacksRef.current.onReady?.();
    }, 2500);

    const handleMessage = async (e) => {
      // Ignorer tout message ne provenant pas de la passerelle de paiement
      if (expectedOrigin && e.origin !== expectedOrigin) return;

      const raw = e.data;
      const msg =
        typeof raw === 'string'
          ? raw
          : raw?.event || raw?.type || raw?.status || '';
      const lower = String(msg).toLowerCase();
      const ref =
        typeof raw === 'object' && raw
          ? raw.reference ||
            raw.transaction_id ||
            raw.tx_ref ||
            Object.values(raw).find((v) => typeof v === 'string' && v.startsWith('IKP-')) ||
            ''
          : '';

      if (lower.endsWith('-ready') || lower === 'ready') {
        clearTimeout(fallbackTimer);
        setIframeReady(true);
        callbacksRef.current.onReady?.();
      } else if (lower.endsWith('-success') || lower === 'payment.success') {
        clearTimeout(fallbackTimer);
        await verifyOrder(ref);
      } else if (lower.endsWith('-close') || lower === 'close') {
        clearTimeout(fallbackTimer);
        callbacksRef.current.onClose?.();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      clearTimeout(fallbackTimer);
      window.removeEventListener('message', handleMessage);
    };
  }, [open, expectedOrigin, verifyOrder]);

  if (!open || !iframeSrc) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-5">
      <div className="relative flex h-[92vh] w-full max-w-[460px] flex-col overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span>Paiement Mobile Money sécurisé</span>
          </div>
          <button
            type="button"
            onClick={() => callbacksRef.current.onClose?.()}
            aria-label="Fermer la fenêtre de paiement"
            className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative flex-1 bg-background">
          {!iframeReady && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-card px-6 text-center">
              <Loader2 className="h-9 w-9 animate-spin text-primary" />
              <p className="text-sm font-bold">Connexion au terminal de paiement…</p>
              <p className="text-xs text-muted-foreground">
                Sélectionnez votre pays, votre opérateur Mobile Money et validez le débit sur votre téléphone.
              </p>
            </div>
          )}

          {verifying && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-card/90 px-6 text-center backdrop-blur-sm">
              <Loader2 className="h-9 w-9 animate-spin text-primary" />
              <p className="text-sm font-bold">Vérification de votre transaction…</p>
              <p className="text-xs text-muted-foreground">
                Nous confirmons le débit avant de générer votre billet PDF.
              </p>
            </div>
          )}

          <iframe
            src={iframeSrc}
            allowTransparency="true"
            allow="payment *; clipboard-write"
            onLoad={() => {
              setIframeReady(true);
              callbacksRef.current.onReady?.();
            }}
            title="Paiement Mobile Money sécurisé"
            className="h-full w-full border-none bg-transparent"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/30 px-4 py-2.5 text-xs">
          <span className="text-muted-foreground">Débit validé sur votre téléphone ?</span>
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
