import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Globe,
  Megaphone,
  Upload,
  Loader2,
  Calendar,
  MapPin,
  FileText,
  ExternalLink,
  X,
  ImageIcon,
  Save,
  Home as HomeIcon,
  Ticket as TicketIcon,
} from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import EmptyState from '@/components/admin/EmptyState';
import ErrorState from '@/components/admin/ErrorState';
import ConfirmDialog from '@/components/admin/ConfirmDialog';
import Reveal from '@/components/Reveal';
import useConfirm from '@/hooks/useConfirm';
import { assetUrl } from '@/lib/assetUrl';
import { cn } from '@/lib/utils';

const makeInitialForm = (placement = 'home') => ({
  title: '',
  subtitle: '',
  eventDate: '',
  venue: '',
  fileUrl: '',
  fileType: 'image',
  ctaText: placement === 'home' ? 'Découvrir' : 'Acheter un billet',
  ctaLink: placement === 'home' ? '/services' : '',
  placement,
  order: 0,
  isPublished: true,
});

export default function AdminBanners() {
  const toast = useToast();
  const confirm = useConfirm();
  const fileRef = useRef(null);

  const [activeTab, setActiveTab] = useState('home');
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => makeInitialForm('home'));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewBanner, setPreviewBanner] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/concert-banners');
      setBanners(res.data.data.banners || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const homeBanners = useMemo(
    () => banners.filter((b) => b.placement === 'home'),
    [banners]
  );
  const ticketBanners = useMemo(
    () => banners.filter((b) => b.placement !== 'home'),
    [banners]
  );

  const displayedBanners = activeTab === 'home' ? homeBanners : ticketBanners;

  const openCreate = () => {
    setEditingId(null);
    setForm(makeInitialForm(activeTab));
    setShowForm(true);
  };

  const openEdit = (banner) => {
    setEditingId(banner._id);
    setForm({
      title: banner.title || '',
      subtitle: banner.subtitle || '',
      eventDate: banner.eventDate || '',
      venue: banner.venue || '',
      fileUrl: banner.fileUrl || '',
      fileType: banner.fileType || 'image',
      ctaText: banner.ctaText || 'Découvrir',
      ctaLink: banner.ctaLink || '',
      placement: banner.placement === 'home' ? 'home' : 'tickets',
      order: banner.order || 0,
      isPublished: Boolean(banner.isPublished),
    });
    setShowForm(true);
  };

  const handleUploadMedia = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/upload/media', formData);
      const { url, fileType } = res.data.data;
      setForm((prev) => ({ ...prev, fileUrl: url, fileType: fileType || 'image' }));
      toast.success('Fichier publicitaire téléversé');
    } catch (err) {
      toast.error('Upload impossible', err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.title.trim().length < 2) {
      toast.error('Titre requis', 'Veuillez renseigner un titre.');
      return;
    }
    if (!form.fileUrl.trim()) {
      toast.error('Fichier requis', 'Téléversez une bannière ou un fichier publicitaire.');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, order: Number(form.order) || 0 };
      if (editingId) {
        const res = await api.put(`/concert-banners/${editingId}`, payload);
        const updated = res.data.data.banner;
        setBanners((prev) => prev.map((b) => (b._id === editingId ? updated : b)));
        toast.success('Bannière mise à jour', updated.title);
      } else {
        const res = await api.post('/concert-banners', payload);
        const created = res.data.data.banner;
        setBanners((prev) => [created, ...prev]);
        toast.success('Bannière enregistrée', created.title);
      }
      setActiveTab(payload.placement === 'home' ? 'home' : 'tickets');
      setShowForm(false);
      setEditingId(null);
      setForm(makeInitialForm(activeTab));
    } catch (err) {
      toast.error('Enregistrement impossible', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (banner) => {
    try {
      const res = await api.patch(`/concert-banners/${banner._id}/publish`, {
        isPublished: !banner.isPublished,
      });
      const updated = res.data.data.banner;
      setBanners((prev) => prev.map((b) => (b._id === banner._id ? updated : b)));
      toast.success(
        updated.isPublished ? 'Bannière publiée' : 'Bannière masquée',
        updated.title
      );
    } catch (err) {
      toast.error('Action impossible', err.message);
    }
  };

  const handleDelete = async (banner) => {
    try {
      await api.delete(`/concert-banners/${banner._id}`);
      setBanners((prev) => prev.filter((b) => b._id !== banner._id));
      toast.success('Bannière supprimée', banner.title);
    } catch (err) {
      toast.error('Suppression impossible', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        icon={Megaphone}
        title="Bannières & Carrousels Publicitaires"
        description="Gérez séparément le carrousel général (au-dessus des Services) et le carrousel de la section Billets."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" /> Nouvelle bannière
          </Button>
        }
      />

      {/* Onglets Carrousel Accueil vs Carrousel Billets */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all',
            activeTab === 'home'
              ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
              : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary'
          )}
        >
          <HomeIcon className="h-3.5 w-3.5" />
          Carrousel Accueil — au-dessus des Services ({homeBanners.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('tickets')}
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all',
            activeTab === 'tickets'
              ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
              : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary'
          )}
        >
          <TicketIcon className="h-3.5 w-3.5" />
          Carrousel Section Billets &amp; Billetterie ({ticketBanners.length})
        </button>
      </div>

      {showForm ? (
        <form
          onSubmit={handleSubmit}
          className="animate-fade-up space-y-5 rounded-3xl border border-primary/25 bg-card p-6 shadow-soft"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="text-lg font-extrabold">
                {editingId ? 'Modifier la bannière' : 'Ajouter une bannière / fichier publicitaire'}
              </h2>
              <p className="text-xs text-muted-foreground">
                Images (JPG, PNG, WebP, GIF), Vidéos (MP4, WebM) ou Flyer PDF.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="bn-placement">Emplacement du carrousel *</Label>
              <Select
                id="bn-placement"
                className="mt-1.5"
                value={form.placement}
                onChange={(e) => setForm((p) => ({ ...p, placement: e.target.value }))}
              >
                <option value="home">Carrousel Page d’accueil (au-dessus des Services)</option>
                <option value="tickets">Carrousel Section Billets &amp; Billetterie</option>
              </Select>
            </div>

            <div>
              <Label htmlFor="bn-title">Titre de la bannière *</Label>
              <Input
                id="bn-title"
                className="mt-1.5"
                placeholder="Ex. Grand Concert Oduc Live 2026"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                required
              />
            </div>

            <div>
              <Label htmlFor="bn-cta">Texte du bouton</Label>
              <Input
                id="bn-cta"
                className="mt-1.5"
                placeholder="Découvrir / Acheter un billet"
                value={form.ctaText}
                onChange={(e) => setForm((p) => ({ ...p, ctaText: e.target.value }))}
              />
            </div>

            <div>
              <Label htmlFor="bn-link">Lien du bouton (optionnel)</Label>
              <Input
                id="bn-link"
                className="mt-1.5"
                placeholder="/services, /boutique, /billetterie…"
                value={form.ctaLink}
                onChange={(e) => setForm((p) => ({ ...p, ctaLink: e.target.value }))}
              />
            </div>

            <div>
              <Label htmlFor="bn-date">Date / Sous-info</Label>
              <Input
                id="bn-date"
                className="mt-1.5"
                placeholder="Samedi 20 Décembre 2026 · 20h00"
                value={form.eventDate}
                onChange={(e) => setForm((p) => ({ ...p, eventDate: e.target.value }))}
              />
            </div>

            <div>
              <Label htmlFor="bn-venue">Lieu / Précision</Label>
              <Input
                id="bn-venue"
                className="mt-1.5"
                placeholder="Palais de la Culture, Abidjan"
                value={form.venue}
                onChange={(e) => setForm((p) => ({ ...p, venue: e.target.value }))}
              />
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="bn-sub">Texte publicitaire / Description</Label>
              <Textarea
                id="bn-sub"
                rows={3}
                className="mt-1.5"
                placeholder="Vivez une expérience exceptionnelle…"
                value={form.subtitle}
                onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-muted/30 p-4">
            <Label className="block">Bannière ou fichier publicitaire *</Label>
            <div className="mt-3 flex flex-wrap items-start gap-4">
              <div className="grid h-36 w-56 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-background">
                {!form.fileUrl ? (
                  <ImageIcon className="h-8 w-8 text-muted-foreground" />
                ) : form.fileType === 'video' ? (
                  <video src={assetUrl(form.fileUrl)} className="h-full w-full object-cover" controls />
                ) : form.fileType === 'pdf' ? (
                  <div className="flex flex-col items-center gap-1.5 p-3 text-center">
                    <FileText className="h-8 w-8 text-primary" />
                    <span className="text-xs font-semibold">Flyer PDF prêt</span>
                  </div>
                ) : (
                  <img
                    src={assetUrl(form.fileUrl)}
                    alt="Aperçu"
                    className="h-full w-full object-cover"
                  />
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
                  {form.fileUrl ? 'Remplacer le fichier' : 'Téléverser bannière / vidéo / PDF'}
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*,video/mp4,video/webm,application/pdf"
                  className="hidden"
                  onChange={handleUploadMedia}
                />
                <p className="text-xs text-muted-foreground">
                  Image (JPG, PNG, WebP, GIF), Vidéo (MP4, WebM) ou PDF — max 15 Mo
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
            <Checkbox
              id="bn-publish"
              label="Publier immédiatement dans le carrousel"
              checked={form.isPublished}
              onChange={(e) => setForm((p) => ({ ...p, isPublished: e.target.checked }))}
            />

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {editingId ? 'Mettre à jour' : 'Publier la bannière'}
              </Button>
            </div>
          </div>
        </form>
      ) : null}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState title="Chargement impossible" message={error} onRetry={load} />
      ) : displayedBanners.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title={
            activeTab === 'home'
              ? 'Aucune bannière pour le carrousel général'
              : 'Aucune bannière pour le carrousel des billets'
          }
          description="Ajoutez une bannière publicitaire pour qu’elle défile automatiquement dans ce carrousel."
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Ajouter une bannière
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {displayedBanners.map((banner, index) => (
            <Reveal
              key={banner._id}
              delay={index * 60}
              className="card-lift overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-muted">
                {banner.fileType === 'video' ? (
                  <video
                    src={assetUrl(banner.fileUrl)}
                    controls
                    className="h-full w-full object-cover"
                  />
                ) : banner.fileType === 'pdf' ? (
                  <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                    <FileText className="h-10 w-10 text-primary" />
                    <a
                      href={assetUrl(banner.fileUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
                    >
                      Ouvrir le flyer PDF <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                ) : (
                  <img
                    src={assetUrl(banner.fileUrl)}
                    alt={banner.title}
                    className="h-full w-full object-cover"
                  />
                )}

                <div className="absolute left-3 top-3 flex gap-1.5">
                  <Badge variant="mint" className="uppercase">
                    {banner.fileType || 'image'}
                  </Badge>
                  <Badge variant={banner.isPublished ? 'success' : 'secondary'}>
                    {banner.isPublished ? 'Publiée' : 'Masquée'}
                  </Badge>
                </div>
              </div>

              <div className="p-5">
                <h3 className="text-lg font-extrabold">{banner.title}</h3>
                {banner.subtitle ? (
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {banner.subtitle}
                  </p>
                ) : null}

                {(banner.eventDate || banner.venue) && (
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                    {banner.eventDate ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-primary" />
                        {banner.eventDate}
                      </span>
                    ) : null}
                    {banner.venue ? (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                        {banner.venue}
                      </span>
                    ) : null}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setPreviewBanner(banner)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Voir
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openEdit(banner)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Modifier
                  </Button>
                  <Button
                    size="sm"
                    variant={banner.isPublished ? 'secondary' : 'default'}
                    onClick={() => handleTogglePublish(banner)}
                  >
                    {banner.isPublished ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Masquer
                      </>
                    ) : (
                      <>
                        <Globe className="h-3.5 w-3.5" /> Publier
                      </>
                    )}
                  </Button>
                  <Button
                    size="icon"
                    variant="destructive"
                    className="ml-auto h-8 w-8"
                    aria-label="Supprimer"
                    onClick={() =>
                      confirm.request({
                        title: 'Supprimer cette bannière ?',
                        description: `« ${banner.title} » sera retirée définitivement.`,
                        confirmLabel: 'Supprimer',
                        onConfirm: () => handleDelete(banner),
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      )}

      {previewBanner ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setPreviewBanner(null)}
          />
          <div className="animate-scale-in relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border bg-card p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setPreviewBanner(null)}
              className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="pr-8 text-xl font-black">{previewBanner.title}</h3>
            {previewBanner.subtitle ? (
              <p className="mt-1 text-sm text-muted-foreground">{previewBanner.subtitle}</p>
            ) : null}
            <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-muted">
              {previewBanner.fileType === 'video' ? (
                <video
                  src={assetUrl(previewBanner.fileUrl)}
                  controls
                  autoPlay
                  className="max-h-[60vh] w-full object-contain"
                />
              ) : previewBanner.fileType === 'pdf' ? (
                <div className="p-10 text-center">
                  <FileText className="mx-auto h-12 w-12 text-primary" />
                  <Button asChild className="mt-4">
                    <a
                      href={assetUrl(previewBanner.fileUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Ouvrir le PDF <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
              ) : (
                <img
                  src={assetUrl(previewBanner.fileUrl)}
                  alt={previewBanner.title}
                  className="max-h-[65vh] w-full object-contain"
                />
              )}
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog {...confirm.dialogProps} />
    </div>
  );
}
