import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase } from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { assetUrl } from '@/lib/assetUrl';

export default function ServiceCard({ service }) {
  const priceLabel = service.isPriceOnRequest
    ? 'Sur devis'
    : service.price > 0
      ? formatPrice(service.price)
      : 'Gratuit';

  return (
    <Link to={`/services/${service.slug}`} className="group block h-full">
      <article className="card-lift flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft hover:border-primary/40">
        <div className="relative aspect-[16/10] overflow-hidden bg-muted">
          {service.image ? (
            <img
              src={assetUrl(service.image)}
              alt={service.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
            />
          ) : (
            <div className="grid h-full place-items-center bg-gradient-to-br from-brand-100 to-accent/40">
              <Briefcase className="h-12 w-12 text-primary" />
            </div>
          )}
          <span className="absolute left-4 top-4 rounded-full bg-background/90 px-3 py-1 text-xs font-bold text-primary shadow-sm backdrop-blur">
            {priceLabel}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-6">
          <h3 className="text-lg font-bold transition-colors duration-200 group-hover:text-primary">
            {service.name}
          </h3>
          <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
            {service.shortDescription || service.description}
          </p>
          <span className="mt-5 inline-flex items-center text-sm font-semibold text-primary">
            En savoir plus
            <ArrowRight className="ml-1.5 h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </span>
        </div>
      </article>
    </Link>
  );
}
