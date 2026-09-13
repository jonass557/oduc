import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Loader2,
  Upload,
  Briefcase,
  Wallet,
  AlignLeft,
  ImageIcon,
  Eye,
  Save,
  Check,
} from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import FormSection from '@/components/admin/FormSection';
import { assetUrl } from '@/lib/assetUrl';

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
  const fileRef = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(serviceSchema),
    defaultValues: { isActive: true, isPriceOnRequest: false },
  });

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
      setValue('image', res.data.data.url, { shouldDirty: true });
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
        toast.success('Service mis à jour', data.name);
      } else {
        await api.post('/services', payload);
        toast.success('Service créé', data.name);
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
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-4">
      <Button asChild variant="ghost" size="sm" className="-ml-3 w-fit">
        <Link to="/admin/services">
          <ArrowLeft className="h-4 w-4" /> Retour aux services
        </Link>
      </Button>

      <AdminPageHeader
        icon={Briefcase}
        title={isEdit ? 'Modifier le service' : 'Nouveau service'}
        description={
          isEdit
            ? 'Mettez à jour les informations de cette prestation.'
            : 'Décrivez la nouvelle prestation proposée à vos clients.'
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-3xl space-y-5">
        <FormSection
          icon={Briefcase}
          title="Informations principales"
          description="Nom affiché sur le site et résumé court pour les cartes."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="svc-name">Nom *</Label>
              <Input id="svc-name" className="mt-1.5" {...register('name')} />
              {errors.name ? (
                <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="svc-short">Courte description</Label>
              <Input
                id="svc-short"
                className="mt-1.5"
                placeholder="Résumé en une phrase (optionnel)"
                {...register('shortDescription')}
              />
            </div>
          </div>
        </FormSection>

        <FormSection
          icon={Wallet}
          title="Tarification"
          description="Laissez vide ou cochez « sur devis » si le prix n’est pas fixe."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="svc-price">Prix (FCFA)</Label>
              <Input
                id="svc-price"
                type="number"
                min="0"
                className="mt-1.5"
                disabled={isPriceOnRequest}
                {...register('price')}
              />
              {errors.price ? (
                <p className="mt-1 text-xs text-destructive">{errors.price.message}</p>
              ) : null}
            </div>
          </div>

          <Checkbox
            id="svc-onrequest"
            label="Prix sur demande (sur devis)"
            description="Aucun montant ne sera affiché publiquement."
            {...register('isPriceOnRequest')}
          />
        </FormSection>

        <FormSection
          icon={AlignLeft}
          title="Description détaillée"
          description="Présentez le déroulé et les bénéfices de la prestation."
        >
          <div>
            <Label htmlFor="svc-description">Description *</Label>
            <Textarea
              id="svc-description"
              className="mt-1.5"
              rows={7}
              placeholder="Décrivez la prestation, son déroulé, ses bénéfices…"
              {...register('description')}
            />
            {errors.description ? (
              <p className="mt-1 text-xs text-destructive">{errors.description.message}</p>
            ) : null}
          </div>
        </FormSection>

        <FormSection
          icon={ImageIcon}
          title="Visuel"
          description="Format paysage recommandé (1200 × 675)."
        >
          <div className="flex flex-wrap items-start gap-4">
            <div className="grid h-28 w-44 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-muted">
              {image ? (
                <img src={assetUrl(image)} alt="" className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
            <div className="space-y-2">
              <Button
                type="button"
                variant="outline"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {image ? "Changer l'image" : 'Téléverser une image'}
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUpload}
              />
              <p className="text-xs text-muted-foreground">JPG, PNG ou WebP — max 5 Mo</p>
            </div>
          </div>
        </FormSection>

        <FormSection
          icon={Eye}
          title="Publication"
          description="Un service inactif reste invisible sur le site public."
        >
          <Checkbox
            id="svc-active"
            label="Service actif"
            description="Visible immédiatement dans la section Services"
            {...register('isActive')}
          />
        </FormSection>

        <div className="glass sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 px-4 py-3 shadow-soft">
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            {isDirty ? (
              <>
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Modifications non enregistrées
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Aucune modification en attente
              </>
            )}
          </p>

          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={() => navigate('/admin/services')}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {isEdit ? 'Enregistrer' : 'Créer le service'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
