import { Link } from 'react-router-dom';
import { Store, ShoppingCart, ShoppingBag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCart } from '@/contexts/CartContext';
import { formatPrice } from '@/lib/utils';
import { assetUrl } from '@/lib/assetUrl';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const outOfStock = product.stock <= 0;
  const discount =
    product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  return (
    <article className="card-lift group flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft hover:border-primary/40">
      <Link to={`/boutique/${product.slug}`} className="relative aspect-square block overflow-hidden bg-muted">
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

        {outOfStock && (
          <span className="absolute inset-x-0 bottom-0 bg-foreground/70 py-1.5 text-center text-xs font-semibold text-background backdrop-blur">
            Rupture de stock
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        {product.category?.name && (
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {product.category.name}
          </p>
        )}
        <Link to={`/boutique/${product.slug}`} className="mt-1 block">
          <h3 className="line-clamp-2 font-bold transition-colors duration-200 group-hover:text-primary">
            {product.name}
          </h3>
        </Link>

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
            className={`mt-1 text-xs font-medium ${
              !outOfStock ? 'text-emerald-600' : 'text-destructive'
            }`}
          >
            {!outOfStock ? 'En stock' : 'Rupture de stock'}
          </p>

          <div className="mt-3.5 grid grid-cols-2 gap-2 border-t border-border/70 pt-3">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={outOfStock}
              onClick={() => addItem(product, 1)}
              className="w-full px-2 text-xs"
              title="Ajouter au panier"
            >
              <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
              Panier
            </Button>
            <Button asChild size="sm" className="w-full px-2 text-xs">
              <Link to={`/boutique/${product.slug}`}>
                <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                Acheter
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
