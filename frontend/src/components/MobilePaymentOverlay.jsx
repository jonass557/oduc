import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, ShieldCheck, X, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { formatPrice } from '@/lib/utils';

/**
 * Tunnel de paiement Mobile Money intégré (iframe sécurisée multi-pays & opérateurs).
 * Le terminal intégré exige `currency=USD` en paramètre d'entrée puis convertit
 * automatiquement vers la devise locale du pays sélectionné (1 USD = 575 XAF/XOF).
 */
export default function MobilePaymentOverlay({
  open,
  endpoint = '',
  publicKey,
  amount,
  currency = 'XOF',
  usdRate = 575,
  customerEmail = '',
  orderId,
  onReady,
  onSuccess,
  onClose,
  onError,
}) {
  const [iframeReady, setIframeReady] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [gatewayError, setGatewayError] = useState('');

  const lastErrorRef = useRef('');
  const callbacksRef = useRef({ onReady, onSuccess, onClose, onError });
  callbacksRef.current = { onReady, onSuccess, onClose, onError };

  const expectedHost = useMemo(() => {
    try {
      return endpoint ? new URL(endpoint).hostname.toLowerCase().replace(/^www\./, '') : '';
    } catch {
      return '';
    }
  }, [endpoint]);

  const isTrustedOrigin = useCallback(
    (origin) => {
      if (!expectedHost) return true;
      try {
        const host = new URL(origin).hostname.toLowerCase().replace(/^www\./, '');
        return host === expectedHost || host.endsWith(`.${expectedHost}`);
      } catch {
        return false;
      }
    },
    [expectedHost]
  );

  const usdAmount = useMemo(() => {
    const num = Number(amount || 0);
    if (!Number.isFinite(num) || num <= 0) return 0;
    const curr = String(currency || 'XOF').trim().toUpperCase();
    if (curr === 'USD') return Number(num.toFixed(2));
    const rate = Number(usdRate) > 0 ? Number(usdRate) : 575;
    // 4 décimales pour préserver l'arrondi exact en FCFA (ex: 200 / 575 = 0.3478 -> 200 FCFA)
    return Number((num / rate).toFixed(4));
  }, [amount, currency, usdRate]);

  const iframeSrc = useMemo(() => {
    if (!open || !publicKey || !orderId || !endpoint || usdAmount <= 0) return '';
    const params = new URLSearchParams({
      pk: String(publicKey).trim(),
      amount: String(usdAmount),
      currency: 'USD',
      order_id: String(orderId).trim(),
    });
    if (customerEmail) {
      params.set('email', String(customerEmail).trim());
    }
    return `${endpoint}?${params.toString()}`;
  }, [open, endpoint, publicKey, usdAmount, orderId, customerEmail]);

  const verifyOrder = useCallback(
    async (reference = '', { gatewayConfirmed = false } = {}) => {
      if (!orderId) return;
      setVerifying(true);
      setGatewayError('');
      try {
        const res = await api.post('/payments/inline/verify', {
          orderId,
          reference,
          gatewayConfirmed,
        });
        const data = res.data.data;
        if (data?.paid) {
          callbacksRef.current.onSuccess?.(data);
        } else {
          const msg =
            'Paiement non encore confirmé. Validez le débit sur votre téléphone (Mobile Money) ou votre carte puis réessayez.';
          setGatewayError(msg);
          callbacksRef.current.onError?.(new Error(msg));
        }
      } catch (err) {
        const msg = err?.message || 'Paiement non encore confirmé.';
        setGatewayError(msg);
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
      setGatewayError('');
      lastErrorRef.current = '';
      return;
    }

    lastErrorRef.current = '';
    setGatewayError('');

    const fallbackTimer = setTimeout(() => {
      setIframeReady(true);
      callbacksRef.current.onReady?.();
    }, 2200);

    const handleMessage = async (e) => {
      if (!isTrustedOrigin(e.origin)) return;

      let raw = e.data;
      if (typeof raw === 'string' && raw.trim().startsWith('{')) {
        try {
          raw = JSON.parse(raw);
        } catch {
          // Garde la chaîne brute
        }
      }

      const msg =
        typeof raw === 'string'
          ? raw
          : raw?.event || raw?.type || raw?.status || '';
      const lower = String(msg).trim().toLowerCase();
      const ref =
        typeof raw === 'object' && raw
          ? raw.ikeepay_ref ||
            raw.reference ||
            raw.transaction_id ||
            raw.tx_ref ||
            Object.values(raw).find((v) => typeof v === 'string' && v.startsWith('IKP-')) ||
            ''
          : '';

      if (lower.endsWith('-error') || lower === 'payment.failed' || lower === 'failed') {
        clearTimeout(fallbackTimer);
        const errMsg = raw?.message || 'Erreur lors du chargement du terminal de paiement.';
        lastErrorRef.current = errMsg;
        setGatewayError(errMsg);
        setIframeReady(true);
        return;
      }

      if (lower.endsWith('-ready') || lower === 'ready') {
        clearTimeout(fallbackTimer);
        setIframeReady(true);
        callbacksRef.current.onReady?.();
      } else if (
        lower.endsWith('-success') ||
        lower.endsWith('_success') ||
        lower === 'payment.success' ||
        lower === 'payment.completed' ||
        lower === 'success' ||
        lower === 'completed' ||
        lower === 'paid' ||
        lower === 'approved'
      ) {
        clearTimeout(fallbackTimer);
        await verifyOrder(ref, { gatewayConfirmed: true });
      } else if (lower.endsWith('-close') || lower === 'close') {
        clearTimeout(fallbackTimer);
        if (!lastErrorRef.current) {
          callbacksRef.current.onClose?.();
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      clearTimeout(fallbackTimer);
      window.removeEventListener('message', handleMessage);
    };
  }, [open, isTrustedOrigin, verifyOrder]);

  if (!open || !iframeSrc) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-5">
      <div className="relative flex h-[92vh] w-full max-w-[460px] flex-col overflow-hidden rounded-3xl border border-border/70 bg-[#0f0f1a] text-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-white/5 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Paiement Mobile Money / Carte · {formatPrice(amount)}</span>
          </div>
          <button
            type="button"
            onClick={() => callbacksRef.current.onClose?.()}
            aria-label="Fermer la fenêtre de paiement"
            className="grid h-8 w-8 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative flex-1">
          {!iframeReady && !gatewayError && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#0f0f1a] px-6 text-center">
              <Loader2 className="h-9 w-9 animate-spin text-emerald-400" />
              <p className="text-sm font-bold">Ouverture du terminal de paiement…</p>
              <p className="text-xs text-white/70">
                Choisissez votre pays et votre opérateur (MTN, Orange, Moov, Wave) pour valider le
                débit sur votre téléphone.
              </p>
            </div>
          )}

          {gatewayError ? (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-[#0f0f1a]/95 px-6 text-center">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-rose-500/20 text-rose-400">
                <AlertCircle className="h-8 w-8" />
              </span>
              <p className="text-base font-bold">Erreur de paiement</p>
              <p className="text-xs text-white/75">{gatewayError}</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setGatewayError('');
                    lastErrorRef.current = '';
                  }}
                >
                  Réessayer
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="border-white/20 text-white hover:bg-white/10"
                  onClick={() => callbacksRef.current.onClose?.()}
                >
                  Fermer
                </Button>
              </div>
            </div>
          ) : null}

          {verifying && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-[#0f0f1a]/90 px-6 text-center backdrop-blur-sm">
              <Loader2 className="h-9 w-9 animate-spin text-emerald-400" />
              <p className="text-sm font-bold">Vérification de votre paiement…</p>
              <p className="text-xs text-white/70">
                Votre billet PDF sera prêt dès confirmation de la transaction.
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

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-white/5 px-4 py-2.5 text-xs">
          <span className="text-white/70">Débit confirmé sur votre téléphone ?</span>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={verifying}
            onClick={() => verifyOrder('')}
          >
            {verifying ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            )}
            Confirmer la réception
          </Button>
        </div>
      </div>
    </div>
  );
}
