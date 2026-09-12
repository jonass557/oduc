import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, Package, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { formatPrice } from '@/lib/utils';

export default function AdminProducts() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/products');
      setProducts(res.data.data.products);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = products.filter((p) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return p.name.toLowerCase().includes(q) || p.slug.includes(q);
  });

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce produit ?')) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success('Produit supprimé');
      load();
    } catch (err) {
      toast.error('Suppression impossible', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">Produits</h1>
          <p className="text-sm text-muted-foreground">Gérez votre catalogue de la boutique.</p>
        </div>
        <Button asChild>
          <Link to="/admin/products/new">
            <Plus className="mr-2 h-4 w-4" /> Nouveau produit
          </Link>
        </Button>
      </div>

      <Input
        placeholder="Rechercher un produit..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="max-w-sm"
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-56 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-destructive">{error}</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-muted/40 p-12 text-center">
          <Package className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-semibold">Aucun produit</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product) => (
            <div key={product._id} className="overflow-hidden rounded-2xl border border-border bg-background shadow-sm">
              <div className="relative aspect-square bg-muted">
                {product.image ? (
                  <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full place-items-center">
                    <Package className="h-8 w-8 text-muted-foreground" />
                  </div>
                )}
                <div className="absolute right-2 top-2 flex gap-1">
                  <Button asChild variant="secondary" size="icon" className="h-8 w-8">
                    <Link to={`/admin/products/${product._id}/edit`} aria-label="Modifier">
                      <Pencil className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button variant="destructive" size="icon" className="h-8 w-8" onClick={() => handleDelete(product._id)} aria-label="Supprimer">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="p-4">
                <p className="truncate font-semibold">{product.name}</p>
                <p className="text-xs text-muted-foreground">{product.category?.name}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-extrabold text-primary">{formatPrice(product.price)}</span>
                  <div className="flex items-center gap-1">
                    <Badge variant={product.isActive ? 'success' : 'secondary'}>
                      {product.isActive ? 'Actif' : 'Inactif'}
                    </Badge>
                    <Badge variant={product.stock > 0 ? 'info' : 'destructive'}>
                      {product.stock > 0 ? `Stock : ${product.stock}` : 'Rupture'}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}