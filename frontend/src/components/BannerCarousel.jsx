import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  MapPin,
  FileText,
  ExternalLink,
  Megaphone,
  Ticket as TicketIcon,
  ArrowRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { assetUrl } from '@/lib/assetUrl';
import { cn } from '@/lib/utils';

/**
 * Carrousel automatique des bannières et fichiers publicitaires.
 */
export default function BannerCarousel({
  banners = [],
  onCtaClick,
  eyebrow = 'Annonce officielle',
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = banners.length;
  const safeIndex = count > 0 ? index % count : 0;

  useEffect(() => {
    if (count <= 1 || paused) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 5000);
    return () => clearInterval(timer);
  }, [count, paused]);

  if (count === 0) return null;

  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-primary/20 bg-brand-900 text-white shadow-brand"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="flex transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${safeIndex * 100}%)` }}
      >
        {banners.map((banner) => (
          <div
            key={banner._id}
            className="grid w-full shrink-0 items-stretch lg:grid-cols-[1.25fr_1fr]"
          >
            <div className="relative min-h-[260px] overflow-hidden bg-brand-950/60 sm:min-h-[340px]">
              {banner.fileType === 'video' ? (
                <video
                  src={assetUrl(banner.fileUrl)}
                  controls
                  playsInline
                  className="h-full w-full object-cover"
                />
              ) : banner.fileType === 'pdf' ? (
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
                    <a href={assetUrl(banner.fileUrl)} target="_blank" rel="noopener noreferrer">
                      Ouvrir le fichier publicitaire
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
              ) : (
                <img
                  src={assetUrl(banner.fileUrl)}
                  alt={banner.title}
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            <div className="relative flex flex-col justify-center p-7 sm:p-10">
              <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.07]" />
              <div className="relative">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-accent">
                  <Megaphone className="h-3.5 w-3.5" />
                  {eyebrow}
                </span>

                <h3 className="mt-4 text-balance text-2xl font-black leading-tight sm:text-3xl">
                  {banner.title}
                </h3>

                {banner.subtitle ? (
                  <p className="mt-3 text-sm leading-relaxed text-brand-100/85">
                    {banner.subtitle}
                  </p>
                ) : null}

                {(banner.eventDate || banner.venue) && (
                  <div className="mt-5 space-y-2 text-sm text-brand-100/90">
                    {banner.eventDate ? (
                      <p className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 shrink-0 text-accent" />
                        {banner.eventDate}
                      </p>
                    ) : null}
                    {banner.venue ? (
                      <p className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 shrink-0 text-accent" />
                        {banner.venue}
                      </p>
                    ) : null}
                  </div>
                )}

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {banner.ctaLink ? (
                    <Button
                      asChild
                      size="lg"
                      className="bg-white text-brand-900 hover:bg-brand-50 hover:brightness-100"
                    >
                      <Link to={banner.ctaLink}>
                        {banner.ctaText || 'Découvrir'}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      size="lg"
                      onClick={onCtaClick}
                      className="bg-white text-brand-900 hover:bg-brand-50 hover:brightness-100"
                    >
                      <TicketIcon className="h-4 w-4" />
                      {banner.ctaText || 'Acheter un ticket'}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {count > 1 ? (
        <>
          <button
            type="button"
            onClick={() => setIndex((i) => (i - 1 + count) % count)}
            aria-label="Bannière précédente"
            className="absolute left-3 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/75"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setIndex((i) => (i + 1) % count)}
            aria-label="Bannière suivante"
            className="absolute right-3 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-black/50 text-white backdrop-blur transition hover:bg-black/75"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 backdrop-blur">
            {banners.map((b, idx) => (
              <button
                key={b._id}
                type="button"
                onClick={() => setIndex(idx)}
                aria-label={`Afficher bannière ${idx + 1}`}
                className={cn(
                  'h-2 rounded-full transition-all',
                  idx === safeIndex ? 'w-6 bg-accent' : 'w-2 bg-white/40 hover:bg-white/70'
                )}
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
