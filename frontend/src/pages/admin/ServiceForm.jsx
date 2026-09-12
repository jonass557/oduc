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

const serviceSchema = z.object({
  name: z.string().min(2, 'Nom requis'),
  description: z.string().min(10, 'Description trop courte'),
  shortDescription: z.string().max(250).optional(),
  price: z.coerce.number().min(0).optional(),
  isPriceOnRequest: z.boolean().optional(),
  image: z.string().optional(),
  isActive: z.boolean().optional(),
});

export default function AdminServiceForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [uploading, setUploading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({ resolver: zodResolver(serviceSchema), defaultValues: { isActive: true } });

  const image = watch('image') || '';
  const isPriceOnRequest = watch('isPriceOnRequest') || false;

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/services/${id}`)
      .then((res) => {
        const s = res.data.data.service;
        reset({
          name: s.name,
          description: s.description,
          shortDescription: s.shortDescription || '',
          price: s.price,
          isPriceOnRequest: s.isPriceOnRequest,
          image: s.image || '',
          isActive: s.isActive,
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
        price: isPriceOnRequest ? 0 : Number(data.price) || 0,
      };
      if (isEdit) {
        await api.put(`/services/${id}`, payload);
        toast.success('Service mis à jour');
      } else {
        await api.post('/services', payload);
        toast.success('Service créé');
      }
      navigate('/admin/services');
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
        <Link to="/admin/services">
          <ArrowLeft className="mr-2 h-4 w-4" /> Retour
        </Link>
      </Button>
      <h1 className="text-2xl font-black">{isEdit ? 'Modifier le service' : 'Nouveau service'}</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 rounded-2xl border border-border bg-background p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Nom *</Label>
            <Input className="mt-1.5" {...register('name')} />
            {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
          </div>
          <div>
            <Label>Prix (FCFA)</Label>
            <Input type="number" min="0" disabled={isPriceOnRequest} {...register('price')} />
            {errors.price && <p className="mt-1 text-xs text-destructive">{errors.price.message}</p>}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input type="checkbox" id="isPriceOnRequest" {...register('isPriceOnRequest')} />
          <Label htmlFor="isPriceOnRequest">Prix sur demande (sur devis)</Label>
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

        <div className="flex items-center gap-2">
          <input type="checkbox" id="isActive" {...register('isActive')} />
          <Label htmlFor="isActive">Service actif (visible sur le site)</Label>
        </div>

        <div className="flex justify-end gap-3 border-t border-border pt-5">
          <Button type="button" variant="outline" onClick={() => navigate('/admin/services')}>
            Annuler
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEdit ? 'Enregistrer' : 'Créer le service'}
          </Button>
        </div>
      </form>
    </div>
  );
}