import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket as TicketIcon,
  Search,
  Calendar,
  MapPin,
  ShoppingCart,
  ShoppingBag,
  Loader2,
  X,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import PageHero from '@/components/PageHero';
import Reveal from '@/components/Reveal';
import BannerCarousel from '@/components/BannerCarousel';
import { useCart } from '@/contexts/CartContext';
import { assetUrl } from '@/lib/assetUrl';
import { cn, formatPrice } from '@/lib/utils';

export default function TicketsPage() {
  const { addTicket } = useCart();
  const [banners, setBanners] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [tierFilter, setTierFilter] = useState('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bannersRes, ticketsRes] = await Promise.all([
        api.get('/concert-banners?placement=tickets').catch(() => ({ data: { data: { banners: [] } } })),
        api.get('/tickets'),
      ]);
      setBanners(bannersRes.data.data.banners || []);
      setTickets(ticketsRes.data.data.tickets || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const tiers = useMemo(() => {
    const unique = new Set(tickets.map((t) => t.tier).filter(Boolean));
    return ['all', ...unique];
  }, [tickets]);

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      if (tierFilter !== 'all' && t.tier !== tierFilter) return false;
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        (t.concertTitle || '').toLowerCase().includes(q) ||
        (t.venue || '').toLowerCase().includes(q) ||
        (t.tier || '').toLowerCase().includes(q)
      );
    });
  }, [tickets, tierFilter, query]);

  const scrollToList = () => {
    const el = document.getElementById('tickets-page-list');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div>
      <PageHero
        eyebrow="Billetterie Officielle"
        icon={TicketIcon}
        title="Billets & Pass Concert"
        description="Réservez vos billets en quelques clics et recevez immédiatement votre code e-ticket après paiement."
      >
        <div className="relative mx-auto max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher un billet, concert, lieu…"
            className="h-12 rounded-2xl bg-background/90 pl-10 pr-10 shadow-soft"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Effacer"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </PageHero>

      <section className="container space-y-10 py-12">
        {/* Carrousel des bannières de la section billets */}
        {banners.length > 0 ? (
          <Reveal>
            <BannerCarousel banners={banners} onCtaClick={scrollToList} />
          </Reveal>
        ) : null}

        {/* Filtres par catégorie de pass */}
        <div id="tickets-page-list" className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {tiers.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTierFilter(t)}
                className={cn(
                  'rounded-full border px-4 py-1.5 text-xs font-semibold transition-all',
                  tierFilter === t
                    ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
                    : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary'
                )}
              >
                {t === 'all' ? 'Tous les pass' : t}
              </button>
            ))}
          </div>

          {!loading && !error ? (
            <p className="text-sm text-muted-foreground">
              <span className="font-bold text-foreground">{filtered.length}</span>{' '}
              {filtered.length > 1 ? 'billets disponibles' : 'billet disponible'}
            </p>
          ) : null}
        </div>

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-80 rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-12 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" onClick={load}>
              <Loader2 className="mr-2 h-4 w-4" /> Réessayer
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-border bg-muted/40 p-14 text-center">
            <TicketIcon className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-lg font-bold">Aucun billet trouvé</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Modifiez votre recherche ou revenez bientôt pour les prochains concerts.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((ticket, index) => {
              const soldOut = ticket.quantity <= 0;
              const detailUrl = `/billetterie/${ticket.slug || ticket._id}`;
              return (
                <Reveal
                  key={ticket._id}
                  delay={(index % 3) * 80}
                  className="card-lift group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft hover:border-primary/40"
                >
                  <Link to={detailUrl} className="relative aspect-[16/10] block overflow-hidden bg-muted">
                    {ticket.image ? (
                      <img
                        src={assetUrl(ticket.image)}
                        alt={ticket.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="grid h-full place-items-center bg-gradient-to-br from-brand-500/15 to-accent/20">
                        <TicketIcon className="h-12 w-12 text-primary/70" />
                      </div>
                    )}
                    <Badge className="absolute left-3 top-3 shadow-sm">
                      {ticket.tier || 'Standard'}
                    </Badge>
                    <Badge
                      variant={soldOut ? 'destructive' : 'mint'}
                      className="absolute right-3 top-3 shadow-sm"
                    >
                      {soldOut ? 'Épuisé' : `${ticket.quantity} places`}
                    </Badge>
                  </Link>

                  <div className="flex flex-1 flex-col p-5">
                    {ticket.concertTitle ? (
                      <p className="text-xs font-bold uppercase tracking-wider text-primary">
                        {ticket.concertTitle}
                      </p>
                    ) : null}
                    <Link to={detailUrl} className="mt-1 block">
                      <h2 className="text-lg font-extrabold transition-colors group-hover:text-primary">
                        {ticket.title}
                      </h2>
                    </Link>
                    {ticket.description ? (
                      <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                        {ticket.description}
                      </p>
                    ) : null}

                    {(ticket.eventDate || ticket.venue) && (
                      <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                        {ticket.eventDate ? (
                          <p className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-primary" />
                            {ticket.eventDate}
                          </p>
                        ) : null}
                        {ticket.venue ? (
                          <p className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-primary" />
                            {ticket.venue}
                          </p>
                        ) : null}
                      </div>
                    )}

                    <div className="mt-auto border-t border-border/70 pt-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
                          Prix du billet
                        </span>
                        <span className="text-xl font-black text-primary">
                          {formatPrice(ticket.price)}
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={soldOut}
                          onClick={() => addTicket(ticket, 1)}
                          className="w-full px-2 text-xs"
                        >
                          <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
                          Ajouter au panier
                        </Button>
                        <Button
                          asChild={!soldOut}
                          size="sm"
                          disabled={soldOut}
                          className="w-full px-2 text-xs"
                        >
                          {soldOut ? (
                            <span>Complet</span>
                          ) : (
                            <Link to={detailUrl}>
                              <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                              Acheter
                            </Link>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
