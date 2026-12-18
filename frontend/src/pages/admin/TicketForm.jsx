import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Loader2,
  Upload,
  Ticket as TicketIcon,
  Wallet,
  AlignLeft,
  ImageIcon,
  Eye,
  Save,
  Check,
  Calendar,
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
import { Checkbox } from '@/components/ui/checkbox';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import FormSection from '@/components/admin/FormSection';
import { assetUrl } from '@/lib/assetUrl';

const ticketSchema = z.object({
  title: z.string().min(2, 'Nom du ticket requis'),
  concertTitle: z.string().max(140).optional(),
  tier: z.string().max(60).optional(),
  eventDate: z.string().max(120).optional(),
  venue: z.string().max(160).optional(),
  price: z.coerce.number().min(0, 'Prix invalide'),
  quantity: z.coerce.number().int().min(0, 'Quantité invalide'),
  description: z.string().max(2000).optional(),
  image: z.string().optional(),
  pdfUrl: z.string().optional(),
  pdfName: z.string().optional(),
  isPublished: z.boolean().optional(),
});

export default function AdminTicketForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [uploading, setUploading] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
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
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      concertTitle: 'Concert Oduc Live',
      tier: 'Standard',
      quantity: 100,
      price: 5000,
      isPublished: true,
    },
  });

  const image = watch('image') || '';
  const pdfUrl = watch('pdfUrl') || '';
  const pdfName = watch('pdfName') || '';

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/tickets/${id}`)
      .then((res) => {
        const t = res.data.data.ticket;
        reset({
          title: t.title,
          concertTitle: t.concertTitle || '',
          tier: t.tier || 'Standard',
          eventDate: t.eventDate || '',
          venue: t.venue || '',
          price: t.price,
          quantity: t.quantity,
          description: t.description || '',
          image: t.image || '',
          pdfUrl: t.pdfUrl || '',
          pdfName: t.pdfName || '',
          isPublished: Boolean(t.isPublished),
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
      toast.success('Image du ticket téléversée');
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
      toast.success('Billet PDF téléversé', file.name);
    } catch (err) {
      toast.error('Upload PDF impossible', err.message);
    } finally {
      setUploadingPdf(false);
    }
  };

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      if (isEdit) {
        await api.put(`/tickets/${id}`, data);
        toast.success('Ticket mis à jour', data.title);
      } else {
        await api.post('/tickets', data);
        toast.success(
          data.isPublished ? 'Ticket créé et publié sur l’accueil' : 'Ticket créé',
          data.title
        );
      }
      navigate('/admin/tickets');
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
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-4">
      <Button asChild variant="ghost" size="sm" className="-ml-3 w-fit">
        <Link to="/admin/tickets">
          <ArrowLeft className="h-4 w-4" /> Retour aux tickets
        </Link>
      </Button>

      <AdminPageHeader
        icon={TicketIcon}
        title={isEdit ? 'Modifier le ticket' : 'Nouveau ticket de concert'}
        description={
          isEdit
            ? 'Modifiez les informations, le prix, l’image ou le statut de publication.'
            : 'Créez un ticket avec son prix et son image, puis publiez-le sur la page d’accueil.'
        }
      />

      <form onSubmit={handleSubmit(onSubmit)} className="mx-auto max-w-3xl space-y-5">
        <FormSection
          icon={TicketIcon}
          title="Informations du ticket"
          description="Nom du pass, catégorie (Standard, VIP…) et nom du concert."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="tck-title">Nom du ticket *</Label>
              <Input
                id="tck-title"
                className="mt-1.5"
                placeholder="Ex. Pass VIP — Concert Oduc"
                {...register('title')}
              />
              {errors.title ? (
                <p className="mt-1 text-xs text-destructive">{errors.title.message}</p>
              ) : null}
            </div>

            <div>
              <Label htmlFor="tck-tier">Type / Catégorie de pass</Label>
              <Input
                id="tck-tier"
                className="mt-1.5"
                placeholder="Standard, VIP, VVIP…"
                {...register('tier')}
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="tck-concert">Nom du concert / événement</Label>
              <Input
                id="tck-concert"
                className="mt-1.5"
                placeholder="Ex. Grand Concert Oduc Live 2026"
                {...register('concertTitle')}
              />
            </div>
          </div>
        </FormSection>

        <FormSection
          icon={Calendar}
          title="Date & lieu"
          description="Informations affichées sur la carte du ticket."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="tck-date">Date &amp; heure</Label>
              <Input
                id="tck-date"
                className="mt-1.5"
                placeholder="Samedi 20 Décembre 2026 · 20h00"
                {...register('eventDate')}
              />
            </div>
            <div>
              <Label htmlFor="tck-venue">Lieu</Label>
              <Input
                id="tck-venue"
                className="mt-1.5"
                placeholder="Palais de la Culture, Abidjan"
                {...register('venue')}
              />
            </div>
          </div>
        </FormSection>

        <FormSection
          icon={Wallet}
          title="Prix & places disponibles"
          description="Définissez le tarif en FCFA et le nombre de places en vente."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="tck-price">Prix (FCFA) *</Label>
              <Input
                id="tck-price"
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
              <Label htmlFor="tck-qty">Places disponibles *</Label>
              <Input
                id="tck-qty"
                type="number"
                min="0"
                step="1"
                className="mt-1.5"
                {...register('quantity')}
              />
              {errors.quantity ? (
                <p className="mt-1 text-xs text-destructive">{errors.quantity.message}</p>
              ) : null}
            </div>
          </div>
        </FormSection>

        <FormSection
          icon={AlignLeft}
          title="Description & avantages"
          description="Précisez ce qui est inclus dans ce pass."
        >
          <div>
            <Label htmlFor="tck-desc">Description</Label>
            <Textarea
              id="tck-desc"
              rows={4}
              className="mt-1.5"
              placeholder="Accès zone VIP, boisson offerte, placement privilégié…"
              {...register('description')}
            />
          </div>
        </FormSection>

        <FormSection
          icon={ImageIcon}
          title="Image du ticket"
          description="Insérez le visuel officiel du ticket (format paysage ou carré)."
        >
          <div className="flex flex-wrap items-start gap-4">
            <div className="grid h-32 w-48 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-muted">
              {image ? (
                <img src={assetUrl(image)} alt="" className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1 space-y-3">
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
                {image ? "Changer l'image du ticket" : 'Insérer une image du ticket'}
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUpload}
              />
              <p className="text-xs text-muted-foreground">JPG, PNG, WebP ou GIF — max 5 Mo</p>
            </div>
          </div>
        </FormSection>

        <FormSection
          icon={FileText}
          title="Billet officiel au format PDF"
          description="Téléversez votre modèle de billet PDF : l’acheteur le recevra immédiatement par e-mail et pourra le télécharger dès validation du paiement."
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
                {pdfUrl ? 'Remplacer le PDF du billet' : 'Uploader le billet en PDF'}
              </Button>
              <input
                ref={pdfRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={handleUploadPdf}
              />
              <span className="text-xs text-muted-foreground">
                PDF uniquement (max 15 Mo). Si vide, un e-ticket PDF officiel est généré automatiquement.
              </span>
            </div>
          </div>
        </FormSection>

        <FormSection
          icon={Eye}
          title="Publication sur la page d’accueil"
          description="Cochez pour publier immédiatement ce ticket dans la section Concert de l’accueil et du dashboard client."
        >
          <Checkbox
            id="tck-publish"
            label="Publier sur la page d’accueil"
            description="Les visiteurs et utilisateurs pourront acheter ce ticket par Mobile Money"
            {...register('isPublished')}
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
                Prêt à enregistrer
              </>
            )}
          </p>

          <div className="flex gap-3">
            <Button type="button" variant="outline" onClick={() => navigate('/admin/tickets')}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {isEdit ? 'Enregistrer' : 'Créer et publier'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
