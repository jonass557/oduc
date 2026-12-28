import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingCart,
  Package,
  Briefcase,
  TrendingUp,
  Loader2,
  RefreshCw,
  ArrowRight,
  Ticket,
  Megaphone,
  Trash2,
} from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import useConfirm from '@/hooks/useConfirm';
import CountUp from '@/components/CountUp';
import Reveal from '@/components/Reveal';
import { formatDateTime, formatPrice, ORDER_STATUS_META } from '@/lib/utils';
import { cn } from '@/lib/utils';

const CARD_STYLES = [
  { icon: ShoppingCart, accent: 'from-brand-500 to-brand-700', label: 'Commandes' },
  { icon: Package, accent: 'from-emerald-500 to-emerald-700', label: 'Produits' },
  { icon: Briefcase, accent: 'from-amber-500 to-amber-600', label: 'Services' },
  { icon: TrendingUp, accent: 'from-indigo-500 to-indigo-700', label: 'Chiffre d’affaires' },
];

export default function AdminDashboard() {
  const toast = useToast();
  const confirm = useConfirm();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingAllOrders, setDeletingAllOrders] = useState(false);
  const [barsReady, setBarsReady] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await api.get('/orders/stats');
      setStats(res.data.data.stats);
      setTimeout(() => setBarsReady(true), 150);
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

  const handleDeleteAllDashboardOrders = async () => {
    setDeletingAllOrders(true);
    try {
      const [prodRes, ticketRes] = await Promise.all([
        api.delete('/orders'),
        api.delete('/tickets/orders/all'),
      ]);
      const prodCount = prodRes.data.data?.deletedCount || 0;
      const ticketCount = ticketRes.data.data?.deletedCount || 0;
      toast.success(
        'Tous les ordres supprimés',
        `${prodCount} ordre(s) produit et ${ticketCount} ordre(s) billet supprimés.`
      );
      await load(true);
    } catch (err) {
      toast.error('Suppression impossible', err.message);
    } finally {
      setDeletingAllOrders(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 w-64 rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-12 text-center">
        <p className="text-sm text-destructive">{error}</p>
        <Button variant="outline" onClick={() => load()}>
          <Loader2 className="mr-2 h-4 w-4" /> Réessayer
        </Button>
      </div>
    );
  }

  const cards = [
    { value: stats.totalOrders, suffix: '', display: null },
    { value: stats.totalProducts, suffix: '', display: null },
    { value: stats.totalServices, suffix: '', display: null },
    { value: stats.totalRevenue, suffix: ' FCFA', display: formatPrice(stats.totalRevenue) },
  ];

  const maxStatus = Math.max(1, ...Object.values(stats.statusCounts || {}));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Tableau de bord</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Vue d’ensemble de votre activité Oduc.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => load(true)} disabled={refreshing}>
            <RefreshCw className={cn('mr-2 h-4 w-4', refreshing && 'animate-spin')} />
            Actualiser
          </Button>
          {(stats.totalOrders > 0 || stats.totalTicketOrders > 0 || stats.ticketsSold > 0 || stats.recentOrders?.length > 0) ? (
            <Button
              variant="destructive"
              disabled={deletingAllOrders}
              onClick={() =>
                confirm.request({
                  title: 'Supprimer tous les ordres du dashboard ?',
                  description:
                    'Tous les ordres produits et tous les ordres billets actuellement enregistrés seront définitivement supprimés.',
                  confirmLabel: 'Tout supprimer',
                  onConfirm: handleDeleteAllDashboardOrders,
                })
              }
            >
              {deletingAllOrders ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              Supprimer tous les ordres
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card, index) => {
          const style = CARD_STYLES[index];
          return (
            <Reveal
              key={style.label}
              delay={index * 80}
              className="card-lift group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-6 shadow-soft hover:border-primary/40"
            >
              <div
                className={cn(
                  'pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br opacity-10 transition-transform duration-500 group-hover:scale-150',
                  style.accent
                )}
              />
              <span
                className={cn(
                  'relative grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br text-white shadow-sm',
                  style.accent
                )}
              >
                <style.icon className="h-5 w-5" />
              </span>
              <p className="relative mt-4 text-3xl font-black tracking-tight">
                {card.display ? (
                  card.display
                ) : (
                  <CountUp value={card.value} suffix={card.suffix} />
                )}
              </p>
              <p className="relative mt-1 text-sm text-muted-foreground">{style.label}</p>
            </Reveal>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Reveal className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Dernières commandes</h2>
            <Button asChild variant="ghost" size="sm">
              <Link to="/admin/orders">
                Tout voir <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          {!stats.recentOrders?.length ? (
            <p className="mt-4 text-sm text-muted-foreground">Aucune commande récente.</p>
          ) : (
            <div className="mt-4 divide-y divide-border">
              {stats.recentOrders.map((order) => {
                const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
                return (
                  <div
                    key={order._id}
                    className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{order.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                      <span className="text-sm font-bold">{formatPrice(order.total)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Reveal>

        <Reveal delay={100} className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
          <h2 className="text-lg font-bold">Répartition par statut</h2>

          {!Object.keys(stats.statusCounts || {}).length ? (
            <p className="mt-4 text-sm text-muted-foreground">Aucune donnée pour le moment.</p>
          ) : (
            <div className="mt-5 space-y-4">
              {Object.entries(ORDER_STATUS_META).map(([key, meta]) => {
                const count = stats.statusCounts[key] || 0;
                const percent = Math.round((count / maxStatus) * 100);
                return (
                  <div key={key}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{meta.label}</span>
                      <span className="font-bold">{count}</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700 transition-all duration-1000 ease-out"
                        style={{ width: barsReady ? `${percent}%` : '0%' }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Reveal>
      </div>

      <Reveal delay={140} className="rounded-2xl border border-primary/20 bg-gradient-to-r from-brand-50/70 via-card to-accent/15 p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Ticket className="h-5 w-5 text-primary" />
              Billetterie Concert &amp; Bannières
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Publiez vos tickets et affiches publicitaires sur la page d’accueil.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/banners">
                <Megaphone className="h-4 w-4" /> Gérer les bannières ({stats.publishedBanners ?? 0} actives)
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/admin/tickets">
                <Ticket className="h-4 w-4" /> Gérer les tickets
              </Link>
            </Button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border/70 bg-background/80 p-4">
            <p className="text-xs text-muted-foreground">Tickets publiés / total</p>
            <p className="mt-1 text-2xl font-black">
              {stats.publishedTickets ?? 0}{' '}
              <span className="text-sm font-medium text-muted-foreground">
                / {stats.totalTickets ?? 0}
              </span>
            </p>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/80 p-4">
            <p className="text-xs text-muted-foreground">Places vendues (Mobile Money)</p>
            <p className="mt-1 text-2xl font-black text-primary">{stats.ticketsSold ?? 0}</p>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/80 p-4">
            <p className="text-xs text-muted-foreground">Recettes billetterie</p>
            <p className="mt-1 text-2xl font-black text-primary">
              {formatPrice(stats.ticketRevenue ?? 0)}
            </p>
          </div>
        </div>
      </Reveal>

      <ConfirmDialog {...confirm.dialogProps} />
    </div>
  );
}
