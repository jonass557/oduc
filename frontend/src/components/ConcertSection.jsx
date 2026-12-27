import { Link } from 'react-router-dom';
import {
  Ticket as TicketIcon,
  Calendar,
  MapPin,
  ShoppingCart,
  ShoppingBag,
  Sparkles,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Reveal from '@/components/Reveal';
import SectionHeading from '@/components/SectionHeading';
import BannerCarousel from '@/components/BannerCarousel';
import { useCart } from '@/contexts/CartContext';
import { assetUrl } from '@/lib/assetUrl';
import { formatPrice } from '@/lib/utils';

export default function ConcertSection({
  banners = [],
  tickets = [],
  loading = false,
  error = null,
  onRetry,
}) {
  const { addTicket } = useCart();

  const scrollToTickets = () => {
    const el = document.getElementById('concert-tickets-grid');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="concert-billetterie"
      className="relative overflow-hidden border-b border-border/60 bg-gradient-to-b from-brand-50/60 via-background to-background py-20"
    >
      <div className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-brand-300/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-accent/25 blur-3xl" />

      <div className="container relative">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            align="left"
            eyebrow="Événement & Billetterie"
            icon={TicketIcon}
            title="Concert Live Oduc — Réservez vos billets"
            description="Découvrez les annonces officielles du concert et achetez vos pass simplement en ligne par Mobile Money."
          />
          <Reveal delay={100} className="flex flex-wrap items-center gap-3">
            {tickets.length > 0 ? (
              <Badge variant="mint" className="px-3.5 py-1.5 text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                {tickets.length} {tickets.length > 1 ? 'billets disponibles' : 'billet disponible'}
              </Badge>
            ) : null}
            <Button asChild variant="outline" className="group">
              <Link to="/billetterie">
                Voir toute la billetterie
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </Button>
          </Reveal>
        </div>

        {/* Carrousel des bannières / fichiers publicitaires */}
        {banners.length > 0 ? (
          <Reveal className="mt-10">
            <BannerCarousel banners={banners} onCtaClick={scrollToTickets} />
          </Reveal>
        ) : null}

        {/* Grille des billets publiés */}
        <div id="concert-tickets-grid" className="mt-10">
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-80 animate-pulse rounded-2xl bg-muted" />
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-10 text-center">
              <p className="text-sm text-destructive">
                Impossible de charger la billetterie pour le moment.
              </p>
              {onRetry ? (
                <Button variant="outline" onClick={onRetry}>
                  <Loader2 className="mr-2 h-4 w-4" /> Réessayer
                </Button>
              ) : null}
            </div>
          ) : tickets.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border bg-card/70 p-10 text-center">
              <TicketIcon className="mx-auto h-10 w-10 text-primary/60" />
              <p className="mt-3 font-bold">La billetterie ouvre bientôt</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Les billets du concert seront affichés ici dès leur publication par l’administrateur.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {tickets.map((ticket, index) => {
                const soldOut = ticket.quantity <= 0;
                const detailUrl = `/billetterie/${ticket.slug || ticket._id}`;
                return (
                  <Reveal
                    key={ticket._id}
                    delay={index * 80}
                    className="card-lift group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft hover:border-primary/40"
                  >
                    <Link to={detailUrl} className="relative aspect-[16/10] block overflow-hidden bg-muted">
                      {ticket.image ? (
                        <img
                          src={assetUrl(ticket.image)}
                          alt={ticket.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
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
                        {soldOut
                          ? 'Épuisé'
                          : `${ticket.quantity} ${ticket.quantity > 1 ? 'places' : 'place'}`}
                      </Badge>
                    </Link>

                    <div className="flex flex-1 flex-col p-5">
                      {ticket.concertTitle ? (
                        <p className="text-xs font-bold uppercase tracking-wider text-primary">
                          {ticket.concertTitle}
                        </p>
                      ) : null}

                      <Link to={detailUrl} className="mt-1 block">
                        <h3 className="text-lg font-extrabold leading-snug transition-colors group-hover:text-primary">
                          {ticket.title}
                        </h3>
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
                            Prix du pass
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
        </div>
      </div>
    </section>
  );
}
