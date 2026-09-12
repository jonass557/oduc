import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Pencil, Trash2, FolderTree, Loader2, Save } from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import EmptyState from '@/components/admin/EmptyState';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import Reveal from '@/components/Reveal';
import useConfirm from '@/hooks/useConfirm';

const categorySchema = z.object({
  name: z.string().min(2, 'Nom requis'),
  description: z.string().max(500).optional(),
  isActive: z.boolean().optional(),
});

const EMPTY = { name: '', description: '', isActive: true };

export default function AdminCategories() {
  const toast = useToast();
  const confirm = useConfirm();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(categorySchema), defaultValues: EMPTY });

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

  const cancelEdit = () => {
    setEditing(null);
    reset(EMPTY);
  };

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/categories/${editing}`, data);
        toast.success('Catégorie mise à jour', data.name);
      } else {
        await api.post('/categories', data);
        toast.success('Catégorie créée', data.name);
      }
      cancelEdit();
      load();
    } catch (err) {
      toast.error('Enregistrement impossible', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    try {
      await api.delete(`/categories/${cat._id}`);
      toast.success('Catégorie supprimée', cat.name);
      load();
    } catch (err) {
      toast.error('Suppression impossible', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={FolderTree}
        title="Catégories"
        description="Organisez le catalogue par familles de produits."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Reveal className="lg:col-span-2">
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4 rounded-2xl border border-border/70 bg-card p-6 shadow-soft"
          >
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand">
                {editing ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </span>
              <h2 className="font-bold">
                {editing ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
              </h2>
            </div>

            <div>
              <Label htmlFor="cat-name">Nom *</Label>
              <Input id="cat-name" className="mt-1.5" {...register('name')} />
              {errors.name ? (
                <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="cat-description">Description</Label>
              <Textarea
                id="cat-description"
                className="mt-1.5"
                rows={3}
                placeholder="Courte présentation de la catégorie (optionnel)"
                {...register('description')}
              />
            </div>

            <Checkbox
              id="cat-active"
              label="Catégorie active"
              description="Visible dans la boutique"
              {...register('isActive')}
            />

            <div className="flex gap-2 border-t border-border pt-4">
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {editing ? 'Mettre à jour' : 'Ajouter'}
              </Button>
              {editing ? (
                <Button type="button" variant="outline" onClick={cancelEdit}>
                  Annuler
                </Button>
              ) : null}
            </div>
          </form>
        </Reveal>

        <div className="lg:col-span-3">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-[76px] rounded-2xl" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <EmptyState
              icon={FolderTree}
              title="Aucune catégorie"
              description="Créez une première catégorie avec le formulaire ci-contre."
            />
          ) : (
            <div className="space-y-2">
              {categories.map((cat, index) => (
                <Reveal
                  key={cat._id}
                  delay={Math.min(index, 8) * 45}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-brand"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-105">
                      <FolderTree className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{cat.name}</p>
                      <p className="truncate text-xs text-muted-foreground">/{cat.slug}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Badge variant={cat.isActive ? 'success' : 'secondary'}>
                      {cat.isActive ? 'Actif' : 'Inactif'}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Modifier"
                      onClick={() => startEdit(cat)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      aria-label="Supprimer"
                      onClick={() =>
                        confirm.request({
                          title: 'Supprimer cette catégorie ?',
                          description: `« ${cat.name} » sera définitivement supprimée.`,
                          confirmLabel: 'Supprimer',
                          onConfirm: () => handleDelete(cat),
                        })
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog {...confirm.dialogProps} />
    </div>
  );
}
