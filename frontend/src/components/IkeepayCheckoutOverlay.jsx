import { useEffect, useMemo, useState } from 'react';
import api from '@/lib/api';

/**
 * Tunnel de paiement Ikeepay Inline Checkout.
 * L'iframe reste masquée (`display: none`) jusqu'à réception du signal `ikeepay-ready`.
 */
export default function IkeepayCheckoutOverlay({
  open,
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
  const [ready, setReady] = useState(false);

  const iframeSrc = useMemo(() => {
    if (!open || !publicKey || !orderId) return '';
    const params = new URLSearchParams({
      pk: publicKey,
      amount: String(amount ?? 0),
      currency: currency || 'XOF',
      order_id: orderId,
    });
    if (redirectUrl) {
      params.set('redirect_url', redirectUrl);
    }
    return `https://ikeepay.com/checkout/v1/inline?${params.toString()}`;
  }, [open, publicKey, amount, currency, orderId, redirectUrl]);

  useEffect(() => {
    if (!open) {
      setReady(false);
      return;
    }

    const handleMessage = async (e) => {
      const msg = typeof e.data === 'string' ? e.data : e.data?.event || e.data?.type;
      const ref = typeof e.data === 'object' ? e.data?.ikeepay_ref || e.data?.reference || '' : '';

      if (msg === 'ikeepay-ready') {
        setReady(true);
        onReady?.();
      } else if (msg === 'ikeepay-success') {
        setReady(false);
        try {
          const res = await api.post('/payments/ikeepay/verify', {
            orderId,
            reference: ref,
          });
          onSuccess?.(res.data.data);
        } catch (err) {
          onError?.(err);
        }
      } else if (msg === 'ikeepay-close') {
        setReady(false);
        onClose?.();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [open, orderId, onReady, onSuccess, onClose, onError]);

  if (!open || !iframeSrc) return null;

  return (
    <div
      id="ikeepay-overlay"
      className="fixed inset-0 z-[70] items-center justify-center bg-black/40 backdrop-blur-sm"
      style={{ display: ready ? 'flex' : 'none' }}
    >
      <div className="relative h-[90vh] w-full max-w-[450px]">
        <iframe
          id="ikeepay-iframe"
          src={iframeSrc}
          allowTransparency="true"
          title="Paiement sécurisé Ikeepay"
          className="h-full w-full border-none bg-transparent"
        />
      </div>
    </div>
  );
}
