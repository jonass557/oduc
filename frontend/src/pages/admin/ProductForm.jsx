import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Loader2, Upload } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';

const productSchema = z.object({
  name: z.string().min(2, 'Nom requis'),
  category: z.string().min(1, 'Catégorie requise'),
  price: z.coerce.number().min(0, 'Prix invalide'),
  compareAtPrice: z.coerce.number().min(0).optional().nullable(),
  stock: z.coerce.number().int().min(0).optional(),
  description: z.string().min(10, 'Description trop courte'),
  shortDescription: z.string().max(250).optional(),
  image: z.string().optional(),
  featured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export default function AdminProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [uploading, setUploading] = useState(false);
  const [categories, setCategories] = useState([]);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({ resolver: zodResolver(productSchema), defaultValues: { isActive: true, stock: 0 } });

  const image = watch('image') || '';

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.data.categories)).catch(() => {});
    if (!isEdit) return;
    api
      .get(`/products/${id}`)
      .then((res) => {
        const p = res.data.data.product;
        reset({
          name: p.name,
          category: p.category?._id || '',
          price: p.price,
          compareAtPrice: p.compareAtPrice,
          stock: p.stock,
          description: p.description,
          shortDescription: p.shortDescription || '',
          image: p.image || '',
          featured: p.featured,
          isActive: p.isActive,
        });
      })
      .catch((err) => toast.error('Chargement impossible', err.message))
      .finally(() => setLoading(false));
  }, [id, isEdit, reset, toast]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await api.post('/upload', formData);
      setValue('image', res.data.data.url);
      toast.success('Image téléversée');
    } catch (err) {
      toast.error('Upload impossible', err.message);
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      const payload = {
        ...data,
        shortDescription: data.shortDescription || data.description.slice(0, 200),
        compareAtPrice: data.compareAtPrice || null,
      };
      if (isEdit) {
        await api.put(`/products/${id}`, payload);
        toast.success('Produit mis à jour');
      } else {
        await api.post('/products', payload);
        toast.success('Produit créé');
      }
      navigate('/admin/products');
    } catch (err) {
      toast.error('Enregistrement impossible', err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-3">
        <Link to="/admin/products">
          <ArrowLeft className="mr-2 h-4 w-4" /> Retour
        </Link>
      </Button>
      <h1 className="text-2xl font-black">{isEdit ? 'Modifier le produit' : 'Nouveau produit'}</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 rounded-2xl border border-border bg-background p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Nom *</Label>
            <Input className="mt-1.5" {...register('name')} />
            {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div>
            <Label>Catégorie *</Label>
            <select
              className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              {...register('category')}
            >
              <option value="">Sélectionner...</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
            {errors.category && <p className="mt-1 text-xs text-destructive">{errors.category.message}</p>}
          </div>
          <div>
            <Label>Prix (FCFA) *</Label>
            <Input className="mt-1.5" type="number" min="0" step="any" {...register('price')} />
            {errors.price && <p className="mt-1 text-xs text-destructive">{errors.price.message}</p>}
          </div>
          <div>
            <Label>Prix barré (optionnel)</Label>
            <Input className="mt-1.5" type="number" min="0" step="any" {...register('compareAtPrice')} />
          </div>
          <div>
            <Label>Stock</Label>
            <Input className="mt-1.5" type="number" min="0" step="1" {...register('stock')} />
          </div>
        </div>

        <div>
          <Label>Courte description</Label>
          <Input className="mt-1.5" {...register('shortDescription')} placeholder="Résumé en une phrase (optionnel)" />
        </div>
        <div>
          <Label>Description *</Label>
          <Textarea className="mt-1.5" rows={6} {...register('description')} />
          {errors.description && <p className="mt-1 text-xs text-destructive">{errors.description.message}</p>}
        </div>

        <div>
          <Label>Image</Label>
          <div className="mt-1.5 flex items-start gap-4">
            <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted">
              {image ? (
                <img src={image} alt="" className="h-full w-full object-cover" />
              ) : (
                <Upload className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
            <div className="space-y-2">
              <Button type="button" variant="outline" disabled={uploading}>
                {uploading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <label className="cursor-pointer">
                  {image ? 'Changer l\'image' : 'Téléverser'}
                  <input type="file" accept="image/*" className="hidden" onChange={handleUpload} />
                </label>
              </Button>
              <p className="text-xs text-muted-foreground">JPG, PNG ou WebP — max 5 Mo</p>
            </div>
          </div>
        </div>

        <div className="flex gap-6">
          <div className="flex items-center gap-2">
            <input type="checkbox" id="isActive" {...register('isActive')} />
            <Label htmlFor="isActive">Actif</Label>
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="featured" {...register('featured')} />
            <Label htmlFor="featured">Mis en avant</Label>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-border pt-5">
          <Button type="button" variant="outline" onClick={() => navigate('/admin/products')}>
            Annuler
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEdit ? 'Enregistrer' : 'Créer le produit'}
          </Button>
        </div>
      </form>
    </div>
  );
}