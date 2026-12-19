import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Loader2,
  Upload,
  Package,
  Wallet,
  AlignLeft,
  ImageIcon,
  Eye,
  Save,
  Check,
  FileText,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Select } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import FormSection from '@/components/admin/FormSection';
import { assetUrl } from '@/lib/assetUrl';

const productSchema = z.object({
  name: z.string().min(2, 'Nom requis'),
  category: z.string().min(1, 'Catégorie requise'),
  price: z.coerce.number().min(0, 'Prix invalide'),
  compareAtPrice: z.coerce.number().min(0).optional().nullable(),
  stock: z.coerce.number().int().min(0).optional(),
  description: z.string().min(10, 'Description trop courte'),
  shortDescription: z.string().max(250).optional(),
  image: z.string().optional(),
  pdfUrl: z.string().optional(),
  pdfName: z.string().optional(),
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
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [categories, setCategories] = useState([]);
  const fileRef = useRef(null);
  const pdfRef = useRef(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: { isActive: true, featured: false, stock: 0 },
  });

  const image = watch('image') || '';
  const pdfUrl = watch('pdfUrl') || '';
  const pdfName = watch('pdfName') || '';

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.data.categories))
      .catch(() => {});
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
          pdfUrl: p.pdfUrl || '',
          pdfName: p.pdfName || '',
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
      setValue('image', res.data.data.url, { shouldDirty: true });
      toast.success('Image téléversée');
    } catch (err) {
      toast.error('Upload impossible', err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleUploadPdf = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPdf(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/upload/media', formData);
      setValue('pdfUrl', res.data.data.url, { shouldDirty: true });
      setValue('pdfName', file.name, { shouldDirty: true });
      toast.success('Fichier PDF téléversé', file.name);
    } catch (err) {
      toast.error('Upload PDF impossible', err.message);
    } finally {
      setUploadingPdf(false);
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
        toast.success('Produit mis à jour', data.name);
      } else {
        await api.post('/products', payload);
        toast.success('Produit créé', data.name);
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
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-4">
      <Button asChild variant="ghost" size="sm" className="-ml-3 w-fit">
        <Link to="/admin/products">
          <ArrowLeft className="h-4 w-4" /> Retour aux produits
        </Link>
      </Button>

      <AdminPageHeader
        icon={Package}
        title={isEdit ? 'Modifier le produit' : 'Nouveau produit'}
        description={
          isEdit
            ? 'Mettez à jour la fiche de cet article.'
            : 'Renseignez la fiche du nouvel article de la boutique.'
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-3xl space-y-5">
        <FormSection
          icon={Package}
          title="Informations principales"
          description="Nom affiché, catégorie de rattachement et résumé court."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="prd-name">Nom *</Label>
              <Input id="prd-name" className="mt-1.5" {...register('name')} />
              {errors.name ? (
                <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="prd-category">Catégorie *</Label>
              <Select id="prd-category" className="mt-1.5" {...register('category')}>
                <option value="">Sélectionner…</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
              {errors.category ? (
                <p className="mt-1 text-xs text-destructive">{errors.category.message}</p>
              ) : null}
            </div>
          </div>

          <div>
            <Label htmlFor="prd-short">Courte description</Label>
            <Input
              id="prd-short"
              className="mt-1.5"
              placeholder="Résumé en une phrase (optionnel)"
              {...register('shortDescription')}
            />
          </div>
        </FormSection>

        <FormSection
          icon={Wallet}
          title="Tarification & stock"
          description="Le prix barré met en avant une remise sur la fiche produit."
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="prd-price">Prix (FCFA) *</Label>
              <Input
                id="prd-price"
                type="number"
                min="0"
                step="any"
                className="mt-1.5"
                {...register('price')}
              />
              {errors.price ? (
                <p className="mt-1 text-xs text-destructive">{errors.price.message}</p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="prd-compare">Prix barré</Label>
              <Input
                id="prd-compare"
                type="number"
                min="0"
                step="any"
                className="mt-1.5"
                placeholder="Optionnel"
                {...register('compareAtPrice')}
              />
            </div>

            <div>
              <Label htmlFor="prd-stock">Stock</Label>
              <Input
                id="prd-stock"
                type="number"
                min="0"
                step="1"
                className="mt-1.5"
                {...register('stock')}
              />
            </div>
          </div>
        </FormSection>

        <FormSection
          icon={AlignLeft}
          title="Description détaillée"
          description="Présentez les caractéristiques et les bénéfices du produit."
        >
          <div>
            <Label htmlFor="prd-description">Description *</Label>
            <Textarea
              id="prd-description"
              className="mt-1.5"
              rows={7}
              placeholder="Décrivez le produit, ses matériaux, ses dimensions…"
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
          description="Format carré recommandé (800 × 800)."
        >
          <div className="flex flex-wrap items-start gap-4">
            <div className="grid h-32 w-32 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-muted">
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
          icon={FileText}
          title="Billet / Fichier PDF téléchargeable (optionnel)"
          description="Si ce produit est un billet ou document numérique, téléversez son PDF : il sera envoyé par email et téléchargeable immédiatement après paiement."
        >
          <div className="space-y-3">
            {pdfUrl ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 p-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText className="h-5 w-5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{pdfName || 'Billet PDF joint'}</p>
                    <a
                      href={assetUrl(pdfUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      Aperçu PDF <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => {
                    setValue('pdfUrl', '', { shouldDirty: true });
                    setValue('pdfName', '', { shouldDirty: true });
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Retirer
                </Button>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                disabled={uploadingPdf}
                onClick={() => pdfRef.current?.click()}
              >
                {uploadingPdf ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {pdfUrl ? 'Remplacer le PDF' : 'Uploader un billet PDF'}
              </Button>
              <input
                ref={pdfRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={handleUploadPdf}
              />
              <span className="text-xs text-muted-foreground">PDF uniquement — max 15 Mo</span>
            </div>
          </div>
        </FormSection>

        <FormSection
          icon={Eye}
          title="Publication"
          description="Un produit inactif reste invisible sur le site public."
        >
          <div className="space-y-3">
            <Checkbox
              id="prd-active"
              label="Produit actif"
              description="Visible immédiatement dans la boutique"
              {...register('isActive')}
            />
            <Checkbox
              id="prd-featured"
              label="Mettre en avant"
              description="Apparaît dans la sélection de la page d’accueil"
              {...register('featured')}
            />
          </div>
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
            <Button type="button" variant="outline" onClick={() => navigate('/admin/products')}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {isEdit ? 'Enregistrer' : 'Créer le produit'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
