import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Pencil, Trash2, FolderTree, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const categorySchema = z.object({
  name: z.string().min(2, 'Nom requis'),
  description: z.string().max(500).optional(),
  isActive: z.boolean().optional(),
});

export default function AdminCategories() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(categorySchema), defaultValues: { isActive: true } });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/categories');
      setCategories(res.data.data.categories);
    } catch (err) {
      toast.error('Chargement impossible', err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const startEdit = (cat) => {
    setEditing(cat._id);
    reset({ name: cat.name, description: cat.description || '', isActive: cat.isActive });
  };

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/categories/${editing}`, data);
        toast.success('Catégorie mise à jour');
      } else {
        await api.post('/categories', data);
        toast.success('Catégorie créée');
      }
      reset({ name: '', description: '', isActive: true });
      setEditing(null);
      load();
    } catch (err) {
      toast.error('Enregistrement impossible', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer cette catégorie ?')) return;
    try {
      await api.delete(`/categories/${id}`);
      toast.success('Catégorie supprimée');
      load();
    } catch (err) {
      toast.error('Suppression impossible', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black">Catégories</h1>
        <p className="text-sm text-muted-foreground">Organisez vos produits par catégorie.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4 rounded-2xl border border-border bg-background p-6 shadow-sm lg:col-span-2"
        >
          <h2 className="font-bold">{editing ? 'Modifier la catégorie' : 'Nouvelle catégorie'}</h2>
          <div>
            <Label>Nom *</Label>
            <Input className="mt-1.5" {...register('name')} />
            {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div>
            <Label>Description</Label>
            <Textarea className="mt-1.5" rows={3} {...register('description')} />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="isActive" {...register('isActive')} />
            <Label htmlFor="isActive">Active</Label>
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editing ? 'Mettre à jour' : 'Ajouter'}
            </Button>
            {editing && (
              <Button type="button" variant="outline" onClick={() => { setEditing(null); reset({ name: '', description: '', isActive: true }); }}>
                Annuler
              </Button>
            )}
          </div>
        </form>

        <div className="lg:col-span-3">
          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-16 rounded-2xl" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-2xl border border-border bg-muted/40 p-12 text-center">
              <FolderTree className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-3 font-semibold">Aucune catégorie</p>
            </div>
          ) : (
            <div className="space-y-2">
              {categories.map((cat) => (
                <div key={cat._id} className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-4 shadow-sm">
                  <div>
                    <p className="font-semibold">{cat.name}</p>
                    <p className="text-xs text-muted-foreground">/{cat.slug}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={cat.isActive ? 'success' : 'secondary'}>
                      {cat.isActive ? 'Actif' : 'Inactif'}
                    </Badge>
                    <Button variant="ghost" size="icon" onClick={() => startEdit(cat)} aria-label="Modifier">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDelete(cat._id)} aria-label="Supprimer">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}