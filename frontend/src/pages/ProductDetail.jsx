import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Store,
  ShoppingCart,
  ShoppingBag,
  Package,
  Star,
  Truck,
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  Minus,
  Plus,
  MessageCircle,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useCart } from '@/contexts/CartContext';
import Reveal from '@/components/Reveal';
import ProductCard from '@/components/ProductCard';
import { formatPrice } from '@/lib/utils';
import { assetUrl } from '@/lib/assetUrl';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setQuantity(1);
    setActiveImage(0);
    try {
      const res = await api.get(`/products/slug/${slug}`);
      const found = res.data.data.product;
      setProduct(found);

      if (found?.category?._id) {
        const all = await api.get(`/products?active=true&category=${found.category.slug}`);
        setRelated(
          (all.data.data.products || []).filter((item) => item._id !== found._id).slice(0, 4)
        );
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="container py-16">
        <Skeleton className="h-6 w-48" />
        <div className="mt-6 grid gap-10 lg:grid-cols-2">
          <Skeleton className="aspect-square rounded-3xl" />
          <div className="space-y-4">
            <Skeleton className="h-9 w-3/4" />
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-12 w-52 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container py-24 text-center">
        <p className="font-semibold text-destructive">{error || 'Produit introuvable'}</p>
        <Button asChild variant="outline" className="mt-5">
          <Link to="/boutique">
            <ArrowLeft className="mr-2 h-4 w-4" /> Retour à la boutique
          </Link>
        </Button>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;
  const images = (product.images?.length ? product.images : product.image ? [product.image] : []).map(assetUrl);
  const discount =
    product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  const handleAdd = () => {
    if (outOfStock) return;
    addItem(product, quantity);
  };

  const handleBuyNow = () => {
    if (outOfStock) return;
    addItem(product, quantity);
    navigate('/checkout');
  };

  return (
    <div>
      <div className="container pt-10">
        <nav className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link to="/" className="transition-colors hover:text-primary">
            Accueil
          </Link>
          <span>/</span>
          <Link to="/boutique" className="transition-colors hover:text-primary">
            Boutique
          </Link>
          {product.category?.name ? (
            <>
              <span>/</span>
              <Link
                to={`/boutique?categorie=${product.category.slug}`}
                className="transition-colors hover:text-primary"
              >
                {product.category.name}
              </Link>
            </>
          ) : null}
          <span>/</span>
          <span className="font-medium text-foreground">{product.name}</span>
        </nav>
      </div>

      <section className="container py-10">
        <div className="grid gap-12 lg:grid-cols-2">
          <Reveal className="space-y-4">
            <div className="group relative aspect-square overflow-hidden rounded-3xl border border-border/70 bg-muted shadow-soft">
              {images.length > 0 ? (
                <img
                  src={images[activeImage]}
                  alt={product.name}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="grid h-full place-items-center bg-gradient-to-br from-brand-100 to-accent/40">
                  <Store className="h-20 w-20 text-primary" />
                </div>
              )}
              {discount > 0 && (
                <Badge variant="destructive" className="absolute left-4 top-4 px-3 py-1 text-sm">
                  -{discount}%
                </Badge>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex gap-3">
                {images.map((image, index) => (
                  <button
                    key={image}
                    type="button"
                    onClick={() => setActiveImage(index)}
                    className={`h-20 w-20 overflow-hidden rounded-xl border-2 transition-all duration-300 ${
                      activeImage === index
                        ? 'border-primary shadow-brand'
                        : 'border-border hover:border-primary/40'
                    }`}
                  >
                    <img src={image} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </Reveal>

          <Reveal delay={120}>
            {product.category?.name ? (
              <Link
                to={`/boutique?categorie=${product.category.slug}`}
                className="text-xs font-bold uppercase tracking-widest text-primary hover:underline"
              >
                {product.category.name}
              </Link>
            ) : null}

            <h1 className="mt-3 text-balance text-3xl font-black tracking-tight sm:text-4xl">
              {product.name}
            </h1>

            <div className="mt-3 flex items-center gap-3">
              <span className="flex gap-0.5">
                {[...Array(5)].map((_, star) => (
                  <Star key={star} className="h-4 w-4 fill-amber-400 text-amber-400" />
                ))}
              </span>
              <span className="text-sm text-muted-foreground">Produit sélectionné par Oduc</span>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <span className="text-3xl font-black text-primary">{formatPrice(product.price)}</span>
              {product.compareAtPrice > product.price && (
                <>
                  <span className="text-lg text-muted-foreground line-through">
                    {formatPrice(product.compareAtPrice)}
                  </span>
                  <Badge variant="destructive">-{discount}%</Badge>
                </>
              )}
            </div>

            <p className="mt-5 text-pretty leading-relaxed text-muted-foreground">
              {product.description}
            </p>

            {product.shortDescription ? (
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-border/70 bg-muted/40 p-4">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <p className="text-sm text-muted-foreground">{product.shortDescription}</p>
              </div>
            ) : null}

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <div className="flex items-center rounded-xl border border-border bg-background shadow-sm">
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-r-none"
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                  aria-label="Diminuer"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-12 text-center font-bold">{quantity}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-l-none"
                  onClick={() => setQuantity((value) => value + 1)}
                  aria-label="Augmenter"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              <Button size="lg" onClick={handleBuyNow} disabled={outOfStock} className="group flex-1 sm:flex-none">
                {outOfStock ? (
                  <>
                    <Package className="h-4 w-4" /> Rupture de stock
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    Acheter maintenant
                  </>
                )}
              </Button>

              <Button size="lg" variant="secondary" onClick={handleAdd} disabled={outOfStock} className="flex-1 sm:flex-none">
                <ShoppingCart className="h-4 w-4" />
                Ajouter au panier
              </Button>

              <Button asChild size="lg" variant="outline">
                <Link to="/contact">
                  <MessageCircle className="h-4 w-4" />
                  Poser une question
                </Link>
              </Button>
            </div>

            <p
              className={`mt-4 text-sm font-semibold ${
                outOfStock ? 'text-destructive' : 'text-emerald-600'
              }`}
            >
              {outOfStock ? 'Produit momentanément indisponible' : `En stock — ${product.stock} unité${product.stock > 1 ? 's' : ''} disponible${product.stock > 1 ? 's' : ''}`}
            </p>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {[
                { icon: Truck, label: 'Livraison rapide', text: '24 – 72h' },
                { icon: CreditCard, label: 'Paiement', text: 'Mobile Money' },
                { icon: ShieldCheck, label: 'Qualité', text: 'Vérifiée' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-border/70 bg-card p-4 text-center shadow-soft transition-transform duration-300 hover:-translate-y-1"
                >
                  <item.icon className="mx-auto h-5 w-5 text-primary" />
                  <p className="mt-2 text-xs font-bold">{item.label}</p>
                  <p className="text-[11px] text-muted-foreground">{item.text}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {related.length > 0 && (
        <section className="border-t border-border/60 bg-muted/30 py-16">
          <div className="container">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-2xl font-black tracking-tight">Vous aimerez aussi</h2>
              <Button asChild variant="outline">
                <Link to="/boutique">Toute la boutique</Link>
              </Button>
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item, index) => (
                <Reveal key={item._id} delay={index * 80}>
                  <ProductCard product={item} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
