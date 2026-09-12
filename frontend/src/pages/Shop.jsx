import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Store, Search, Loader2, PackageX, SlidersHorizontal, X } from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import PageHero from '@/components/PageHero';
import ProductCard from '@/components/ProductCard';
import Reveal from '@/components/Reveal';
import { cn } from '@/lib/utils';

const SORTS = [
  { value: 'featured', label: 'Pertinence' },
  { value: 'price-asc', label: 'Prix croissant' },
  { value: 'price-desc', label: 'Prix décroissant' },
  { value: 'name', label: 'Nom (A → Z)' },
];

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeCategory = searchParams.get('categorie') || '';

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('featured');
  const [maxPrice, setMaxPrice] = useState('');

  useEffect(() => {
    api
      .get('/categories?active=true')
      .then((res) => setCategories(res.data.data.categories))
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (activeCategory) params.set('category', activeCategory);
      const res = await api.get(`/products?active=true&${params.toString()}`);
      setProducts(res.data.data.products);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [activeCategory]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    let list = products;

    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (product) =>
          product.name.toLowerCase().includes(q) ||
          product.shortDescription?.toLowerCase().includes(q) ||
          product.category?.name?.toLowerCase().includes(q)
      );
    }

    if (maxPrice) {
      list = list.filter((product) => product.price <= Number(maxPrice));
    }

    const sorted = [...list];
    if (sort === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    return sorted;
  }, [products, query, maxPrice, sort]);

  const selectCategory = (slug) => {
    const next = new URLSearchParams(searchParams);
    if (slug) next.set('categorie', slug);
    else next.delete('categorie');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setQuery('');
    setMaxPrice('');
    setSort('featured');
    selectCategory('');
  };

  const hasFilters = Boolean(query || maxPrice || sort !== 'featured' || activeCategory);

  return (
    <div>
      <PageHero
        eyebrow="Notre boutique"
        icon={Store}
        title="Commandez vos produits en ligne"
        description="Livraison disponible. Paiement à la livraison ou Mobile Money."
      >
        <div className="relative mx-auto max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher un produit..."
            className="h-12 rounded-2xl bg-background/90 pl-10 shadow-soft"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </PageHero>

      <section className="container py-12">
        <div className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground">
              <SlidersHorizontal className="h-4 w-4 text-primary" /> Filtres
            </span>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => selectCategory('')}
                className={cn(
                  'rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-300',
                  activeCategory === ''
                    ? 'bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
                    : 'border border-border bg-background text-foreground/70 hover:border-primary/40 hover:text-primary'
                )}
              >
                Tout
              </button>
              {categories.map((cat) => (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => selectCategory(cat.slug)}
                  className={cn(
                    'rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-300',
                    activeCategory === cat.slug
                      ? 'bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
                      : 'border border-border bg-background text-foreground/70 hover:border-primary/40 hover:text-primary'
                  )}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="ml-auto flex flex-wrap items-center gap-2">
              <Input
                type="number"
                min="0"
                placeholder="Prix max (FCFA)"
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
                className="h-9 w-40 rounded-lg text-xs"
              />
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium shadow-sm transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
              >
                {SORTS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  <X className="mr-1.5 h-3.5 w-3.5" /> Réinitialiser
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-8">
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <Skeleton key={i} className="h-96 rounded-2xl" />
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
            <div className="rounded-2xl border border-border bg-muted/40 p-14 text-center">
              <PackageX className="mx-auto h-12 w-12 text-muted-foreground" />
              <p className="mt-4 text-lg font-semibold">Aucun produit trouvé</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Modifiez vos filtres ou réessayez plus tard.
              </p>
              {hasFilters && (
                <Button variant="outline" className="mt-5" onClick={resetFilters}>
                  Réinitialiser les filtres
                </Button>
              )}
            </div>
          ) : (
            <>
              <p className="mb-6 text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">{filtered.length}</span> produit
                {filtered.length > 1 ? 's' : ''} trouvé{filtered.length > 1 ? 's' : ''}
              </p>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filtered.map((product, index) => (
                  <Reveal key={product._id} delay={(index % 4) * 70}>
                    <ProductCard product={product} />
                  </Reveal>
                ))}
              </div>
            </>
          )}
        </div>

        <Reveal className="mt-16 flex flex-col items-center gap-4 rounded-3xl border border-primary/15 bg-gradient-to-br from-brand-50 via-background to-accent/30 p-10 text-center">
          <h2 className="text-2xl font-black tracking-tight">Vous ne trouvez pas votre bonheur ?</h2>
          <p className="max-w-xl text-muted-foreground">
            Contactez-nous : nous pouvons rechercher un produit spécifique pour vous.
          </p>
          <Button asChild size="lg">
            <Link to="/contact">Demander un produit</Link>
          </Button>
        </Reveal>
      </section>
    </div>
  );
}
