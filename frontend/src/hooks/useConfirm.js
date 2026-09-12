import { useCallback, useState } from 'react';

/**
 * Pilote une `ConfirmDialog` unique à partir d'une page de liste.
 *
 * ```jsx
 * const confirm = useConfirm();
 * ...
 * <Button onClick={() => confirm.request({
 *   title: 'Supprimer ce service ?',
 *   description: 'Cette action est définitive.',
 *   onConfirm: () => handleDelete(service._id),
 * })} />
 * ...
 * <ConfirmDialog {...confirm.dialogProps} />
 * ```
 */
export default function useConfirm() {
  const [pending, setPending] = useState(null);
  const [loading, setLoading] = useState(false);

  const request = useCallback((options) => setPending(options), []);

  const close = useCallback(() => {
    if (loading) return;
    setPending(null);
  }, [loading]);

  const confirm = useCallback(async () => {
    if (!pending?.onConfirm) return;
    setLoading(true);
    try {
      await pending.onConfirm();
      setPending(null);
    } finally {
      setLoading(false);
    }
  }, [pending]);

  return {
    request,
    close,
    confirm,
    dialogProps: {
      open: Boolean(pending),
      title: pending?.title,
      description: pending?.description,
      confirmLabel: pending?.confirmLabel,
      destructive: pending?.destructive ?? true,
      loading,
      onConfirm: confirm,
      onCancel: close,
    },
  };
}
