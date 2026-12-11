import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ticket as TicketIcon,
  Calendar,
  MapPin,
  Smartphone,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Reveal from '@/components/Reveal';
import SectionHeading from '@/components/SectionHeading';
import BannerCarousel from '@/components/BannerCarousel';
import TicketPurchaseModal from '@/components/TicketPurchaseModal';
import { assetUrl } from '@/lib/assetUrl';
import { formatPrice } from '@/lib/utils';

export default function ConcertSection({
  banners = [],
  tickets = [],
  onTicketPurchased,
}) {
  const [selectedTicket, setSelectedTicket] = useState(null);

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
            description="Découvrez les annonces officielles du concert et achetez vos pass simplement en ligne."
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
          {tickets.length === 0 ? (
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
                return (
                  <Reveal
                    key={ticket._id}
                    delay={index * 80}
                    className="card-lift group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft hover:border-primary/40"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-muted">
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
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      {ticket.concertTitle ? (
                        <p className="text-xs font-bold uppercase tracking-wider text-primary">
                          {ticket.concertTitle}
                        </p>
                      ) : null}

                      <h3 className="mt-1 text-lg font-extrabold leading-snug">
                        {ticket.title}
                      </h3>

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

                      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/70 pt-4">
                        <div>
                          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                            Prix du pass
                          </p>
                          <p className="text-xl font-black text-primary">
                            {formatPrice(ticket.price)}
                          </p>
                        </div>

                        <Button
                          disabled={soldOut}
                          onClick={() => setSelectedTicket(ticket)}
                          className="shrink-0"
                        >
                          <Smartphone className="h-4 w-4" />
                          {soldOut ? 'Complet' : 'Acheter'}
                        </Button>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <TicketPurchaseModal
        ticket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
        onSuccess={(order, remainingQuantity) => {
          onTicketPurchased?.(selectedTicket?._id, remainingQuantity, order);
        }}
      />
    </section>
  );
}
