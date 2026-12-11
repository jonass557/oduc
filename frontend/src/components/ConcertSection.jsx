import { useState } from 'react';
import {
  Ticket as TicketIcon,
  Calendar,
  MapPin,
  Smartphone,
  ChevronLeft,
  ChevronRight,
  FileText,
  ExternalLink,
  Megaphone,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Reveal from '@/components/Reveal';
import SectionHeading from '@/components/SectionHeading';
import TicketPurchaseModal from '@/components/TicketPurchaseModal';
import { assetUrl } from '@/lib/assetUrl';
import { cn, formatPrice } from '@/lib/utils';

export default function ConcertSection({
  banners = [],
  tickets = [],
  onTicketPurchased,
}) {
  const [bannerIndex, setBannerIndex] = useState(0);
  const [selectedTicket, setSelectedTicket] = useState(null);

  const safeIndex = banners.length > 0 ? bannerIndex % banners.length : 0;
  const activeBanner = banners[safeIndex];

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
            title="Concert Live Oduc — Réservez vos tickets"
            description="Découvrez les annonces officielles du concert et achetez vos pass simplement par Mobile Money."
          />
          {tickets.length > 0 ? (
            <Reveal delay={100}>
              <Badge variant="mint" className="px-3.5 py-1.5 text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                {tickets.length} {tickets.length > 1 ? 'pass disponibles' : 'pass disponible'}
              </Badge>
            </Reveal>
          ) : null}
        </div>

        {/* Bannières / fichiers publicitaires du concert */}
        {activeBanner ? (
          <Reveal className="mt-10 overflow-hidden rounded-3xl border border-primary/20 bg-brand-900 text-white shadow-brand">
            <div className="grid items-stretch lg:grid-cols-[1.25fr_1fr]">
              <div className="relative min-h-[260px] overflow-hidden bg-brand-950/60 sm:min-h-[340px]">
                {activeBanner.fileType === 'video' ? (
                  <video
                    src={assetUrl(activeBanner.fileUrl)}
                    controls
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : activeBanner.fileType === 'pdf' ? (
                  <div className="flex h-full flex-col items-center justify-center gap-4 bg-gradient-to-br from-brand-800 to-brand-950 p-8 text-center">
                    <span className="grid h-16 w-16 place-items-center rounded-2xl bg-white/10 text-accent">
                      <FileText className="h-8 w-8" />
                    </span>
                    <div>
                      <p className="text-lg font-bold">Flyer / Programme publicitaire (PDF)</p>
                      <p className="mt-1 text-xs text-brand-100/75">
                        Consultez ou téléchargez l’affiche officielle du concert.
                      </p>
                    </div>
                    <Button
                      asChild
                      variant="outline"
                      className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                    >
                      <a
                        href={assetUrl(activeBanner.fileUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Ouvrir le fichier publicitaire
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                  </div>
                ) : (
                  <img
                    src={assetUrl(activeBanner.fileUrl)}
                    alt={activeBanner.title}
                    className="h-full w-full object-cover"
                  />
                )}

                {banners.length > 1 ? (
                  <div className="absolute bottom-4 right-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setBannerIndex((i) => (i - 1 + banners.length) % banners.length)
                      }
                      aria-label="Bannière précédente"
                      className="grid h-9 w-9 place-items-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/75"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setBannerIndex((i) => (i + 1) % banners.length)}
                      aria-label="Bannière suivante"
                      className="grid h-9 w-9 place-items-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/75"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="relative flex flex-col justify-center p-7 sm:p-10">
                <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.07]" />
                <div className="relative">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-accent">
                    <Megaphone className="h-3.5 w-3.5" />
                    Annonce officielle
                  </span>

                  <h3 className="mt-4 text-balance text-2xl font-black leading-tight sm:text-3xl">
                    {activeBanner.title}
                  </h3>

                  {activeBanner.subtitle ? (
                    <p className="mt-3 text-sm leading-relaxed text-brand-100/85">
                      {activeBanner.subtitle}
                    </p>
                  ) : null}

                  {(activeBanner.eventDate || activeBanner.venue) && (
                    <div className="mt-5 space-y-2 text-sm text-brand-100/90">
                      {activeBanner.eventDate ? (
                        <p className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 shrink-0 text-accent" />
                          {activeBanner.eventDate}
                        </p>
                      ) : null}
                      {activeBanner.venue ? (
                        <p className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 shrink-0 text-accent" />
                          {activeBanner.venue}
                        </p>
                      ) : null}
                    </div>
                  )}

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <Button
                      size="lg"
                      onClick={scrollToTickets}
                      className="bg-white text-brand-900 hover:bg-brand-50 hover:brightness-100"
                    >
                      <TicketIcon className="h-4 w-4" />
                      {activeBanner.ctaText || 'Acheter un ticket'}
                    </Button>

                    {banners.length > 1 ? (
                      <div className="flex items-center gap-1.5 pl-2">
                        {banners.map((b, idx) => (
                          <button
                            key={b._id}
                            type="button"
                            onClick={() => setBannerIndex(idx)}
                            aria-label={`Afficher bannière ${idx + 1}`}
                            className={cn(
                              'h-2 rounded-full transition-all',
                              idx === safeIndex ? 'w-6 bg-accent' : 'w-2 bg-white/30'
                            )}
                          />
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        ) : null}

        {/* Grille des tickets publiés */}
        <div id="concert-tickets-grid" className="mt-10">
          {tickets.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border bg-card/70 p-10 text-center">
              <TicketIcon className="mx-auto h-10 w-10 text-primary/60" />
              <p className="mt-3 font-bold">La billetterie ouvre bientôt</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Les tickets du concert seront affichés ici dès leur publication par l’administrateur.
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
