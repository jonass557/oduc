import { Link } from 'react-router-dom';
import { Store } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatPrice } from '@/lib/utils';
import { assetUrl } from '@/lib/assetUrl';

export default function ProductCard({ product }) {
  const discount =
    product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  return (
    <Link to={`/boutique/${product.slug}`} className="group block h-full">
      <article className="card-lift flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft hover:border-primary/40">
        <div className="relative aspect-square overflow-hidden bg-muted">
          {product.image ? (
            <img
              src={assetUrl(product.image)}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
            />
          ) : (
            <div className="grid h-full place-items-center bg-gradient-to-br from-brand-100 to-accent/40">
              <Store className="h-12 w-12 text-primary" />
            </div>
          )}

          {discount > 0 && (
            <Badge variant="destructive" className="absolute left-3 top-3">
              -{discount}%
            </Badge>
          )}

          {product.stock <= 0 && (
            <span className="absolute inset-x-0 bottom-0 bg-foreground/70 py-1.5 text-center text-xs font-semibold text-background backdrop-blur">
              Rupture de stock
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-5">
          {product.category?.name && (
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {product.category.name}
            </p>
          )}
          <h3 className="mt-1 line-clamp-2 font-bold transition-colors duration-200 group-hover:text-primary">
            {product.name}
          </h3>

          {product.shortDescription && (
            <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
              {product.shortDescription}
            </p>
          )}

          <div className="mt-auto pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg font-extrabold text-primary">
                {formatPrice(product.price)}
              </span>
              {product.compareAtPrice > product.price && (
                <span className="text-sm text-muted-foreground line-through">
                  {formatPrice(product.compareAtPrice)}
                </span>
              )}
            </div>
            <p
              className={`mt-1.5 text-xs font-medium ${
                product.stock > 0 ? 'text-emerald-600' : 'text-destructive'
              }`}
            >
              {product.stock > 0 ? 'En stock' : 'Rupture de stock'}
            </p>
          </div>
        </div>
      </article>
    </Link>
  );
}
