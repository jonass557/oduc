import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  Ticket as TicketIcon,
  Search,
  X,
  Globe,
  EyeOff,
  Calendar,
  MapPin,
  Smartphone,
  RefreshCw,
  Megaphone,
} from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import EmptyState from '@/components/admin/EmptyState';
import ErrorState from '@/components/admin/ErrorState';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import Reveal from '@/components/Reveal';
import useConfirm from '@/hooks/useConfirm';
import {
  cn,
  formatDateTime,
  formatPrice,
  MOBILE_MONEY_OPERATORS,
  TICKET_PAYMENT_STATUS_META,
} from '@/lib/utils';
import { assetUrl } from '@/lib/assetUrl';

const OPERATOR_LABELS = Object.fromEntries(MOBILE_MONEY_OPERATORS.map((o) => [o.id, o.label]));

export default function AdminTickets() {
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState('catalog');
  const [tickets, setTickets] = useState([]);
  const [ticketOrders, setTicketOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [publishFilter, setPublishFilter] = useState('all');
  const [viewingTicket, setViewingTicket] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [ticketsRes, ordersRes] = await Promise.all([
        api.get('/tickets'),
        api.get('/tickets/orders/all'),
      ]);
      setTickets(ticketsRes.data.data.tickets || []);
      setTicketOrders(ordersRes.data.data.ticketOrders || []);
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

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (publishFilter === 'published' && !t.isPublished) return false;
      if (publishFilter === 'draft' && t.isPublished) return false;
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        (t.concertTitle || '').toLowerCase().includes(q) ||
        (t.tier || '').toLowerCase().includes(q) ||
        (t.venue || '').toLowerCase().includes(q)
      );
    });
  }, [tickets, query, publishFilter]);

  const filteredOrders = useMemo(() => {
    if (!query.trim()) return ticketOrders;
    const q = query.trim().toLowerCase();
    return ticketOrders.filter(
      (o) =>
        o.ticketCode.toLowerCase().includes(q) ||
        (o.buyer?.fullName || '').toLowerCase().includes(q) ||
        (o.mobileMoneyPhone || '').includes(q) ||
        (o.ticketSnapshot?.title || '').toLowerCase().includes(q)
    );
  }, [ticketOrders, query]);

  const handleTogglePublish = async (ticket) => {
    setTogglingId(ticket._id);
    try {
      const res = await api.patch(`/tickets/${ticket._id}/publish`, {
        isPublished: !ticket.isPublished,
      });
      const updated = res.data.data.ticket;
      setTickets((prev) => prev.map((t) => (t._id === ticket._id ? updated : t)));
      if (viewingTicket?._id === ticket._id) setViewingTicket(updated);
      toast.success(
        updated.isPublished ? 'Ticket publié sur l’accueil' : 'Ticket retiré de l’accueil',
        updated.title
      );
    } catch (err) {
      toast.error('Action impossible', err.message);
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (ticket) => {
    try {
      await api.delete(`/tickets/${ticket._id}`);
      setTickets((prev) => prev.filter((t) => t._id !== ticket._id));
      if (viewingTicket?._id === ticket._id) setViewingTicket(null);
      toast.success('Ticket supprimé', ticket.title);
    } catch (err) {
      toast.error('Suppression impossible', err.message);
    }
  };

  const handleUpdateOrderStatus = async (order, paymentStatus) => {
    try {
      const res = await api.put(`/tickets/orders/${order._id}/status`, { paymentStatus });
      const updated = res.data.data.ticketOrder;
      setTicketOrders((prev) => prev.map((o) => (o._id === order._id ? { ...o, ...updated } : o)));
      toast.success('Statut mis à jour', order.ticketCode);
    } catch (err) {
      toast.error('Mise à jour impossible', err.message);
    }
  };

  const totalSold = ticketOrders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((sum, o) => sum + (o.quantity || 0), 0);
  const totalRevenue = ticketOrders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((sum, o) => sum + (o.total || 0), 0);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={TicketIcon}
        title="Tickets Concert"
        description="Créez, visualisez, modifiez, publiez ou supprimez vos tickets de concert."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/admin/banners">
                <Megaphone className="h-4 w-4" /> Bannières Concert
              </Link>
            </Button>
            <Button variant="outline" onClick={() => load(true)} disabled={refreshing}>
              <RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} />
              Actualiser
            </Button>
            <Button asChild>
              <Link to="/admin/tickets/new">
                <Plus className="h-4 w-4" /> Nouveau ticket
              </Link>
            </Button>
          </div>
        }
      />

      {/* Onglets Catalogue / Ventes */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all',
              tab === 'catalog'
                ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
                : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-primary'
            )}
          >
            <TicketIcon className="h-3.5 w-3.5" />
            Tickets ({tickets.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('sales')}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all',
              tab === 'sales'
                ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
                : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-primary'
            )}
          >
            <Smartphone className="h-3.5 w-3.5" />
            Ventes Mobile Money ({ticketOrders.length})
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span>
            Places vendues : <strong className="text-foreground">{totalSold}</strong>
          </span>
          <span>
            Recettes : <strong className="text-primary">{formatPrice(totalRevenue)}</strong>
          </span>
        </div>
      </div>

      {/* Barre de recherche & filtres */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={
              tab === 'catalog'
                ? 'Rechercher un ticket, concert, lieu…'
                : 'Rechercher par code, acheteur ou n° Mobile Money…'
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10 pr-10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Effacer la recherche"
              className="absolute right-3 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        {tab === 'catalog' ? (
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'Tous' },
              { id: 'published', label: 'Publiés' },
              { id: 'draft', label: 'Brouillons' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setPublishFilter(f.id)}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-semibold transition-all',
                  publishFilter === f.id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-72 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState title="Chargement impossible" message={error} onRetry={() => load()} />
      ) : tab === 'catalog' ? (
        filteredTickets.length === 0 ? (
          <EmptyState
            icon={TicketIcon}
            title={query || publishFilter !== 'all' ? 'Aucun résultat' : 'Aucun ticket créé'}
            description={
              query || publishFilter !== 'all'
                ? 'Aucun ticket ne correspond à ces critères.'
                : 'Créez votre premier ticket de concert, ajoutez son image et publiez-le sur la page d’accueil.'
            }
            action={
              <Button asChild>
                <Link to="/admin/tickets/new">
                  <Plus className="h-4 w-4" /> Créer un ticket
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredTickets.map((ticket, index) => (
              <Reveal
                key={ticket._id}
                delay={Math.min(index, 8) * 45}
                className="card-lift group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft hover:border-primary/40"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                  {ticket.image ? (
                    <img
                      src={assetUrl(ticket.image)}
                      alt={ticket.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="grid h-full place-items-center">
                      <TicketIcon className="h-10 w-10 text-muted-foreground" />
                    </div>
                  )}

                  <Badge className="absolute left-3 top-3">{ticket.tier || 'Standard'}</Badge>

                  {ticket.pdfUrl ? (
                    <Badge variant="mint" className="absolute bottom-3 left-3 shadow-sm">
                      PDF joint
                    </Badge>
                  ) : null}

                  <Badge
                    variant={ticket.isPublished ? 'success' : 'secondary'}
                    className="absolute right-3 top-3"
                  >
                    {ticket.isPublished ? 'Publié sur l’accueil' : 'Brouillon'}
                  </Badge>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">
                    {ticket.concertTitle || 'Concert'}
                  </p>
                  <h3 className="mt-0.5 truncate text-base font-extrabold" title={ticket.title}>
                    {ticket.title}
                  </h3>

                  {(ticket.eventDate || ticket.venue) && (
                    <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                      {ticket.eventDate ? (
                        <p className="flex items-center gap-1.5 truncate">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-primary" />
                          {ticket.eventDate}
                        </p>
                      ) : null}
                      {ticket.venue ? (
                        <p className="flex items-center gap-1.5 truncate">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                          {ticket.venue}
                        </p>
                      ) : null}
                    </div>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-lg font-black text-primary">
                      {formatPrice(ticket.price)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {ticket.quantity} restant(s) · {ticket.soldCount || 0} vendu(s)
                    </span>
                  </div>

                  {/* Actions : Voir, Modifier, Publier, Supprimer */}
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setViewingTicket(ticket)}
                      title="Voir les détails"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Voir
                    </Button>
                    <Button asChild size="sm" variant="outline" title="Modifier">
                      <Link to={`/admin/tickets/${ticket._id}/edit`}>
                        <Pencil className="h-3.5 w-3.5" />
                        Modifier
                      </Link>
                    </Button>
                    <Button
                      size="sm"
                      variant={ticket.isPublished ? 'secondary' : 'default'}
                      disabled={togglingId === ticket._id}
                      onClick={() => handleTogglePublish(ticket)}
                    >
                      {ticket.isPublished ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          Masquer
                        </>
                      ) : (
                        <>
                          <Globe className="h-3.5 w-3.5" />
                          Publier
                        </>
                      )}
                    </Button>
                    <Button
                      size="icon"
                      variant="destructive"
                      className="ml-auto h-8 w-8"
                      aria-label="Supprimer"
                      onClick={() =>
                        confirm.request({
                          title: 'Supprimer ce ticket ?',
                          description: `« ${ticket.title} » sera définitivement supprimé.`,
                          confirmLabel: 'Supprimer',
                          onConfirm: () => handleDelete(ticket),
                        })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        )
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={Smartphone}
          title="Aucun achat de ticket"
          description="Les achats de tickets via Mobile Money apparaîtront ici."
        />
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const statusMeta =
              TICKET_PAYMENT_STATUS_META[order.paymentStatus] || TICKET_PAYMENT_STATUS_META.paid;
            return (
              <div
                key={order._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-soft"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-black text-primary">
                      {order.ticketCode}
                    </span>
                    <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                    <Badge variant="mint">{order.ticketSnapshot?.tier || 'Standard'}</Badge>
                  </div>
                  <p className="font-semibold">
                    {order.ticketSnapshot?.title} × {order.quantity}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {order.buyer?.fullName} ({order.buyer?.email}) ·{' '}
                    {OPERATOR_LABELS[order.mobileMoneyOperator] || order.mobileMoneyOperator} :{' '}
                    <strong>{order.mobileMoneyPhone}</strong>
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Réf : {order.sebpayTransactionId || order.paymentReference || 'En attente'} · {formatDateTime(order.createdAt)}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <span className="text-xl font-black text-primary">
                    {formatPrice(order.total)}
                  </span>
                  <div className="flex gap-1.5">
                    {['paid', 'pending', 'cancelled'].map((s) => (
                      <button
                        key={s}
                        type="button"
                        disabled={order.paymentStatus === s}
                        onClick={() => handleUpdateOrderStatus(order, s)}
                        className={cn(
                          'rounded-full border px-2.5 py-1 text-[11px] font-semibold transition',
                          order.paymentStatus === s
                            ? 'border-primary bg-primary text-white'
                            : 'border-border text-muted-foreground hover:border-primary/40 hover:text-primary'
                        )}
                      >
                        {TICKET_PAYMENT_STATUS_META[s]?.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Voir Ticket */}
      {viewingTicket ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setViewingTicket(null)}
          />
          <div className="animate-scale-in relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-border bg-card shadow-2xl">
            <button
              type="button"
              onClick={() => setViewingTicket(null)}
              aria-label="Fermer"
              className="absolute right-4 top-4 z-10 grid h-8 w-8 place-items-center rounded-full bg-background/80 text-muted-foreground shadow-sm hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="aspect-[16/10] w-full overflow-hidden bg-muted">
              {viewingTicket.image ? (
                <img
                  src={assetUrl(viewingTicket.image)}
                  alt={viewingTicket.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="grid h-full place-items-center">
                  <TicketIcon className="h-12 w-12 text-muted-foreground" />
                </div>
              )}
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{viewingTicket.tier || 'Standard'}</Badge>
                <Badge variant={viewingTicket.isPublished ? 'success' : 'secondary'}>
                  {viewingTicket.isPublished ? 'Publié sur la page d’accueil' : 'Brouillon'}
                </Badge>
              </div>

              <p className="mt-3 text-xs font-bold uppercase tracking-wider text-primary">
                {viewingTicket.concertTitle}
              </p>
              <h2 className="mt-1 text-2xl font-black">{viewingTicket.title}</h2>

              <p className="mt-2 text-2xl font-black text-primary">
                {formatPrice(viewingTicket.price)}
              </p>

              {(viewingTicket.eventDate || viewingTicket.venue) && (
                <div className="mt-4 space-y-1.5 text-sm text-muted-foreground">
                  {viewingTicket.eventDate ? (
                    <p className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-primary" />
                      {viewingTicket.eventDate}
                    </p>
                  ) : null}
                  {viewingTicket.venue ? (
                    <p className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-primary" />
                      {viewingTicket.venue}
                    </p>
                  ) : null}
                </div>
              )}

              {viewingTicket.description ? (
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {viewingTicket.description}
                </p>
              ) : null}

              <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-muted/50 p-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Places restantes</p>
                  <p className="text-lg font-black">{viewingTicket.quantity}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Tickets vendus</p>
                  <p className="text-lg font-black text-primary">{viewingTicket.soldCount || 0}</p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <Link to={`/admin/tickets/${viewingTicket._id}/edit`}>
                    <Pencil className="h-4 w-4" />
                    Modifier
                  </Link>
                </Button>
                <Button
                  variant={viewingTicket.isPublished ? 'secondary' : 'default'}
                  onClick={() => handleTogglePublish(viewingTicket)}
                >
                  {viewingTicket.isPublished ? (
                    <>
                      <EyeOff className="h-4 w-4" /> Retirer de l’accueil
                    </>
                  ) : (
                    <>
                      <Globe className="h-4 w-4" /> Publier sur l’accueil
                    </>
                  )}
                </Button>
                <Button
                  variant="destructive"
                  className="ml-auto"
                  onClick={() =>
                    confirm.request({
                      title: 'Supprimer ce ticket ?',
                      description: `« ${viewingTicket.title} » sera définitivement supprimé.`,
                      confirmLabel: 'Supprimer',
                      onConfirm: () => handleDelete(viewingTicket),
                    })
                  }
                >
                  <Trash2 className="h-4 w-4" /> Supprimer
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog {...confirm.dialogProps} />
    </div>
  );
}
