import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Package, Search, X, Eye } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import EmptyState from '@/components/admin/EmptyState';
import ErrorState from '@/components/admin/ErrorState';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import Reveal from '@/components/Reveal';
import useConfirm from '@/hooks/useConfirm';
import { formatPrice } from '@/lib/utils';
import { assetUrl } from '@/lib/assetUrl';

export default function AdminProducts() {
  const toast = useToast();
  const confirm = useConfirm();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [viewingProduct, setViewingProduct] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/products');
      setProducts(res.data.data.products || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!query.trim()) return products;
    const q = query.trim().toLowerCase();
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || (p.slug || '').includes(q)
    );
  }, [products, query]);

  const handleDelete = async (product) => {
    try {
      await api.delete(`/products/${product._id}`);
      setProducts((prev) => prev.filter((p) => p._id !== product._id));
      if (viewingProduct?._id === product._id) setViewingProduct(null);
      toast.success('Produit supprimé', product.name);
    } catch (err) {
      toast.error('Suppression impossible', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Package}
        title="Gestion des Produits"
        description="Ajoutez, visualisez, modifiez ou supprimez les articles de la boutique Oduc."
        actions={
          <Button asChild>
            <Link to="/admin/products/new">
              <Plus className="h-4 w-4" /> Nouveau produit
            </Link>
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher un produit…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10 pr-10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Effacer la recherche"
              className="absolute right-3 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        {!loading && !error ? (
          <p className="text-sm text-muted-foreground">
            <span className="font-bold text-foreground">{filtered.length}</span>{' '}
            {filtered.length > 1 ? 'produits' : 'produit'}
            {query ? ' trouvé(s)' : ' au catalogue'}
          </p>
        ) : null}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-72 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState title="Chargement impossible" message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title={query ? 'Aucun résultat' : 'Aucun produit pour le moment'}
          description={
            query
              ? `Aucun produit ne correspond à « ${query} ».`
              : 'Ajoutez votre premier article pour démarrer la boutique.'
          }
          action={
            query ? (
              <Button variant="outline" onClick={() => setQuery('')}>
                Réinitialiser la recherche
              </Button>
            ) : (
              <Button asChild>
                <Link to="/admin/products/new">
                  <Plus className="h-4 w-4" /> Créer un produit
                </Link>
              </Button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product, index) => {
            const discount =
              product.compareAtPrice > product.price && product.compareAtPrice > 0
                ? Math.round((1 - product.price / product.compareAtPrice) * 100)
                : 0;

            return (
              <Reveal
                key={product._id}
                delay={Math.min(index, 8) * 45}
                className="card-lift group flex flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft hover:border-primary/40"
              >
                <div className="relative aspect-square overflow-hidden bg-muted">
                  {product.image ? (
                    <img
                      src={assetUrl(product.image)}
                      alt={product.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="grid h-full place-items-center">
                      <Package className="h-8 w-8 text-muted-foreground" />
                    </div>
                  )}

                  {discount > 0 ? (
                    <span className="absolute left-2 top-2 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 px-2.5 py-1 text-[11px] font-bold text-white shadow-brand">
                      −{discount}%
                    </span>
                  ) : null}

                  <Badge
                    variant={product.isActive ? 'success' : 'secondary'}
                    className="absolute right-2 top-2 shadow-sm"
                  >
                    {product.isActive ? 'En ligne' : 'Masqué'}
                  </Badge>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <p className="truncate font-semibold" title={product.name}>
                    {product.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {product.category?.name || 'Sans catégorie'}
                  </p>

                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block font-extrabold text-primary">
                        {formatPrice(product.price)}
                      </span>
                      {discount > 0 ? (
                        <span className="block text-xs text-muted-foreground line-through">
                          {formatPrice(product.compareAtPrice)}
                        </span>
                      ) : null}
                    </div>

                    <Badge
                      variant={product.stock > 0 ? 'mint' : 'destructive'}
                      className="shrink-0"
                    >
                      {product.stock > 0 ? `${product.stock} en stock` : 'Rupture'}
                    </Badge>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setViewingProduct(product)}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Voir
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/admin/products/${product._id}/edit`}>
                        <Pencil className="h-3.5 w-3.5" />
                        Modifier
                      </Link>
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      className="ml-auto h-8 w-8"
                      aria-label="Supprimer"
                      onClick={() =>
                        confirm.request({
                          title: 'Supprimer ce produit ?',
                          description: `« ${product.name} » sera définitivement retiré du catalogue.`,
                          confirmLabel: 'Supprimer',
                          onConfirm: () => handleDelete(product),
                        })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      )}

      {viewingProduct ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setViewingProduct(null)}
          />
          <div className="animate-scale-in relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-border bg-card shadow-2xl">
            <button
              type="button"
              onClick={() => setViewingProduct(null)}
              aria-label="Fermer"
              className="absolute right-4 top-4 z-10 grid h-8 w-8 place-items-center rounded-full bg-background/80 text-muted-foreground shadow-sm hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="aspect-square max-h-72 w-full overflow-hidden bg-muted">
              {viewingProduct.image ? (
                <img
                  src={assetUrl(viewingProduct.image)}
                  alt={viewingProduct.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="grid h-full place-items-center">
                  <Package className="h-12 w-12 text-muted-foreground" />
                </div>
              )}
            </div>

            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="mint">{viewingProduct.category?.name || 'Sans catégorie'}</Badge>
                <Badge variant={viewingProduct.isActive ? 'success' : 'secondary'}>
                  {viewingProduct.isActive ? 'En ligne' : 'Masqué'}
                </Badge>
              </div>
              <h2 className="mt-3 text-2xl font-black">{viewingProduct.name}</h2>
              <p className="mt-2 text-2xl font-black text-primary">
                {formatPrice(viewingProduct.price)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Stock : {viewingProduct.stock} unité(s)
              </p>
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {viewingProduct.description}
              </p>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-4">
                <Button asChild variant="outline">
                  <Link to={`/admin/products/${viewingProduct._id}/edit`}>
                    <Pencil className="h-4 w-4" /> Modifier
                  </Link>
                </Button>
                <Button
                  variant="destructive"
                  className="ml-auto"
                  onClick={() =>
                    confirm.request({
                      title: 'Supprimer ce produit ?',
                      description: `« ${viewingProduct.name} » sera définitivement retiré du catalogue.`,
                      confirmLabel: 'Supprimer',
                      onConfirm: () => handleDelete(viewingProduct),
                    })
                  }
                >
                  <Trash2 className="h-4 w-4" /> Supprimer
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog {...confirm.dialogProps} />
    </div>
  );
}
