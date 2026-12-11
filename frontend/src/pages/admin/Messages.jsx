import { useCallback, useEffect, useState } from 'react';
import { Mail, Trash2, RefreshCw, Phone, MessageCircle } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import EmptyState from '@/components/admin/EmptyState';
import ErrorState from '@/components/admin/ErrorState';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import useConfirm from '@/hooks/useConfirm';
import { cn, formatDateTime } from '@/lib/utils';

const STATUS_META = {
  new: { label: 'Nouveau', variant: 'warning' },
  read: { label: 'Lu', variant: 'info' },
  replied: { label: 'Répondu', variant: 'success' },
  archived: { label: 'Archivé', variant: 'secondary' },
};

export default function AdminMessages() {
  const toast = useToast();
  const confirm = useConfirm();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await api.get('/contact');
      setMessages(res.data.data.messages || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (msg, status) => {
    try {
      const res = await api.put(`/contact/${msg._id}/status`, { status });
      const updated = res.data.data.message;
      setMessages((prev) => prev.map((m) => (m._id === msg._id ? updated : m)));
      toast.success('Statut mis à jour');
    } catch (err) {
      toast.error('Mise à jour impossible', err.message);
    }
  };

  const handleDelete = async (msg) => {
    try {
      await api.delete(`/contact/${msg._id}`);
      setMessages((prev) => prev.filter((m) => m._id !== msg._id));
      toast.success('Message supprimé');
    } catch (err) {
      toast.error('Suppression impossible', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Mail}
        title="Messages de contact"
        description="Consultez les demandes envoyées depuis le formulaire de contact."
        actions={
          <Button variant="outline" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
            Actualiser
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState title="Chargement impossible" message={error} onRetry={() => load()} />
      ) : messages.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="Aucun message"
          description="Les messages envoyés via la page Contact apparaîtront ici."
        />
      ) : (
        <div className="space-y-4">
          {messages.map((msg) => {
            const meta = STATUS_META[msg.status] || STATUS_META.new;
            const cleanPhone = String(msg.phone || '').replace(/[^\d]/g, '');
            return (
              <div
                key={msg._id}
                className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-extrabold">{msg.subject}</h3>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      De <strong>{msg.name}</strong> ({msg.email})
                      {msg.phone ? ` · ${msg.phone}` : ''} · {formatDateTime(msg.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button asChild size="sm" variant="outline">
                      <a href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}>
                        <Mail className="h-3.5 w-3.5" /> Email
                      </a>
                    </Button>
                    {cleanPhone ? (
                      <Button asChild size="sm" variant="outline">
                        <a href={`https://wa.me/${cleanPhone}`} target="_blank" rel="noreferrer">
                          <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                        </a>
                      </Button>
                    ) : null}
                    <Button
                      size="icon"
                      variant="destructive"
                      className="h-8 w-8"
                      onClick={() =>
                        confirm.request({
                          title: 'Supprimer ce message ?',
                          description: `Le message de « ${msg.name} » sera supprimé.`,
                          confirmLabel: 'Supprimer',
                          onConfirm: () => handleDelete(msg),
                        })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <p className="mt-4 whitespace-pre-line rounded-xl bg-muted/40 p-4 text-sm text-foreground/90">
                  {msg.message}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {Object.entries(STATUS_META).map(([key, item]) => (
                    <button
                      key={key}
                      type="button"
                      disabled={msg.status === key}
                      onClick={() => updateStatus(msg, key)}
                      className={cn(
                        'rounded-full border px-3 py-1 text-xs font-semibold transition',
                        msg.status === key
                          ? 'border-primary bg-primary text-white'
                          : 'border-border text-muted-foreground hover:border-primary/40 hover:text-primary'
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog {...confirm.dialogProps} />
    </div>
  );
}
