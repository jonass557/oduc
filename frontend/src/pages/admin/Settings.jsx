import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Settings as SettingsIcon,
  KeyRound,
  Webhook,
  Copy,
  Check,
  Save,
  Loader2,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Globe,
  Upload,
  ImageIcon,
  MessageCircle,
  Mail,
  Trash2,
} from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import FormSection from '@/components/admin/FormSection';
import ErrorState from '@/components/admin/ErrorState';
import { assetUrl } from '@/lib/assetUrl';
import { cn } from '@/lib/utils';

function getWebhookUrl() {
  const apiUrl = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(apiUrl)) {
    const base = /\/api$/i.test(apiUrl) ? apiUrl : `${apiUrl}/api`;
    return `${base}/webhooks/ikeepay`;
  }
  return 'https://oduc-api.onrender.com/api/webhooks/ikeepay';
}

export default function AdminSettings() {
  const toast = useToast();
  const { refreshSiteSettings } = useSiteSettings();
  const logoInputRef = useRef(null);

  const [tab, setTab] = useState('site');
  const [loading, setLoading] = useState(true);
  const [savingSite, setSavingSite] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savingIkp, setSavingIkp] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  // Paramètres généraux du site (logo, contact, WhatsApp)
  const [logoUrl, setLogoUrl] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [contactEmail, setContactEmail] = useState('contact@oduc.com');
  const [address, setAddress] = useState('Abidjan, Côte d’Ivoire');
  const [hours, setHours] = useState('Lun – Sam : 8h – 18h');
  const [contactDestination, setContactDestination] = useState('email');

  // Paramètres Ikeepay
  const [enabled, setEnabled] = useState(false);
  const [publicKey, setPublicKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [secretKeyMasked, setSecretKeyMasked] = useState('');
  const [hasSecretKey, setHasSecretKey] = useState(false);
  const [currency, setCurrency] = useState('XOF');
  const [cloudinaryActive, setCloudinaryActive] = useState(null);

  const webhookUrl = getWebhookUrl();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [siteRes, ikpRes, healthRes] = await Promise.all([
        api.get('/settings/site'),
        api.get('/settings/ikeepay'),
        api.get('/health').catch(() => null),
      ]);

      setCloudinaryActive(healthRes?.data?.data?.cloudinary ?? null);

      const s = siteRes.data.data.site || {};
      setLogoUrl(s.logoUrl || '');
      setWhatsappNumber(s.whatsappNumber || '');
      setContactEmail(s.contactEmail || 'contact@oduc.com');
      setAddress(s.address || 'Abidjan, Côte d’Ivoire');
      setHours(s.hours || 'Lun – Sam : 8h – 18h');
      setContactDestination(s.contactDestination || 'email');

      const cfg = ikpRes.data.data.ikeepay || {};
      setEnabled(Boolean(cfg.enabled));
      setPublicKey(cfg.publicKey || '');
      setSecretKeyMasked(cfg.secretKeyMasked || '');
      setHasSecretKey(Boolean(cfg.hasSecretKey));
      setCurrency(cfg.currency || 'XOF');
      setSecretKey('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleUploadLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await api.post('/upload', formData);
      setLogoUrl(res.data.data.url);
      toast.success('Logo téléversé', 'Cliquez sur Enregistrer pour appliquer le nouveau logo.');
    } catch (err) {
      toast.error('Upload impossible', err.message);
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveSite = async (e) => {
    e.preventDefault();
    setSavingSite(true);
    try {
      const res = await api.put('/settings/site', {
        logoUrl: logoUrl.trim(),
        whatsappNumber: whatsappNumber.trim(),
        contactEmail: contactEmail.trim(),
        address: address.trim(),
        hours: hours.trim(),
        contactDestination,
      });
      const updated = res.data.data.site;
      setLogoUrl(updated.logoUrl || '');
      setWhatsappNumber(updated.whatsappNumber || '');
      setContactEmail(updated.contactEmail || 'contact@oduc.com');
      setAddress(updated.address || '');
      setHours(updated.hours || '');
      setContactDestination(updated.contactDestination || 'email');
      await refreshSiteSettings();
      toast.success('Paramètres du site enregistrés');
    } catch (err) {
      toast.error('Enregistrement impossible', err.message);
    } finally {
      setSavingSite(false);
    }
  };

  const handleSaveIkeepay = async (e) => {
    e.preventDefault();
    if (enabled && !publicKey.trim()) {
      toast.error('Clé publique requise', 'Veuillez saisir votre clé publique Ikeepay (pk_...).');
      return;
    }

    setSavingIkp(true);
    try {
      const payload = {
        enabled,
        publicKey: publicKey.trim(),
        currency,
      };
      if (secretKey.trim()) {
        payload.secretKey = secretKey.trim();
      }

      const res = await api.put('/settings/ikeepay', payload);
      const cfg = res.data.data.ikeepay;
      setEnabled(Boolean(cfg.enabled));
      setPublicKey(cfg.publicKey || '');
      setSecretKeyMasked(cfg.secretKeyMasked || '');
      setHasSecretKey(Boolean(cfg.hasSecretKey));
      setCurrency(cfg.currency || 'XOF');
      setSecretKey('');
      toast.success('Paramètres Ikeepay enregistrés');
    } catch (err) {
      toast.error('Enregistrement impossible', err.message);
    } finally {
      setSavingIkp(false);
    }
  };

  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopied(true);
      toast.success('URL Webhook copiée');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Copie impossible');
    }
  };

  return (
    <div className="space-y-6 pb-6">
      <AdminPageHeader
        icon={SettingsIcon}
        title="Paramètres du site & Paiement"
        description="Modifiez le logo, les coordonnées de contact, le routage WhatsApp/Email et vos clés API Ikeepay."
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('site')}
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all',
            tab === 'site'
              ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
              : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary'
          )}
        >
          <Globe className="h-3.5 w-3.5" />
          Logo &amp; Coordonnées Contact
        </button>
        <button
          type="button"
          onClick={() => setTab('ikeepay')}
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all',
            tab === 'ikeepay'
              ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
              : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary'
          )}
        >
          <KeyRound className="h-3.5 w-3.5" />
          Paiement Ikeepay
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      ) : error ? (
        <ErrorState title="Chargement impossible" message={error} onRetry={load} />
      ) : tab === 'site' ? (
        <form onSubmit={handleSaveSite} className="mx-auto max-w-3xl space-y-6">
          <FormSection
            icon={ImageIcon}
            title="Logo de la plateforme"
            description="Affiché dans la barre de navigation et le pied de page."
          >
            <div className="flex flex-wrap items-center gap-4">
              <div className="grid h-20 w-36 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-muted p-2">
                {logoUrl ? (
                  <img
                    src={assetUrl(logoUrl)}
                    alt="Logo Oduc"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs font-semibold text-muted-foreground">Logo par défaut</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={uploadingLogo}
                  onClick={() => logoInputRef.current?.click()}
                >
                  {uploadingLogo ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {logoUrl ? 'Changer le logo' : 'Importer un logo'}
                </Button>
                {logoUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-destructive hover:bg-destructive/10"
                    onClick={() => setLogoUrl('')}
                  >
                    <Trash2 className="h-4 w-4" /> Réinitialiser
                  </Button>
                ) : null}
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleUploadLogo}
                />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/40 px-4 py-3 text-xs">
              <span>Stockage des images (Cloudinary) :</span>
              <Badge variant={cloudinaryActive ? 'success' : 'warning'}>
                {cloudinaryActive === null
                  ? 'Inconnu'
                  : cloudinaryActive
                    ? 'Cloudinary actif'
                    : 'Mode disque local (Render éphémère)'}
              </Badge>
            </div>
          </FormSection>

          <FormSection
            icon={MessageCircle}
            title="Coordonnées de la page Contact & Bouton WhatsApp flottant"
            description="Ces informations s'affichent sur la page Contact, le pied de page et le bouton WhatsApp flottant."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="st-wa">Numéro WhatsApp (avec indicatif, sans +)</Label>
                <Input
                  id="st-wa"
                  className="mt-1.5"
                  placeholder="225680404921"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="st-email">Email de contact</Label>
                <Input
                  id="st-email"
                  type="email"
                  className="mt-1.5"
                  placeholder="contact@oduc.com"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="st-address">Adresse</Label>
                <Input
                  id="st-address"
                  className="mt-1.5"
                  placeholder="Abidjan, Côte d’Ivoire"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="st-hours">Horaires d’ouverture</Label>
                <Input
                  id="st-hours"
                  className="mt-1.5"
                  placeholder="Lun – Sam : 8h – 18h"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                />
              </div>
            </div>
          </FormSection>

          <FormSection
            icon={Mail}
            title="Destination du formulaire de contact"
            description="Choisissez où doivent être envoyés les messages soumis par les visiteurs depuis la page Contact."
          >
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  id: 'whatsapp',
                  icon: MessageCircle,
                  title: 'WhatsApp administrateur',
                  desc: 'Redirige et pré-remplit le message directement vers votre WhatsApp.',
                },
                {
                  id: 'email',
                  icon: Mail,
                  title: 'Boîte Email',
                  desc: 'Enregistre le message et prépare l’envoi vers votre email configuré.',
                },
                {
                  id: 'both',
                  icon: Globe,
                  title: 'Email + WhatsApp',
                  desc: 'Enregistre en base + ouvre l’envoi WhatsApp et l’option email.',
                },
              ].map((option) => {
                const active = contactDestination === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setContactDestination(option.id)}
                    className={cn(
                      'rounded-2xl border p-4 text-left transition-all',
                      active
                        ? 'border-primary bg-primary/5 shadow-sm ring-2 ring-primary/20'
                        : 'border-border bg-background hover:border-primary/40'
                    )}
                  >
                    <option.icon
                      className={cn('h-5 w-5', active ? 'text-primary' : 'text-muted-foreground')}
                    />
                    <p className="mt-2.5 text-sm font-bold">{option.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{option.desc}</p>
                  </button>
                );
              })}
            </div>
          </FormSection>

          <div className="flex justify-end">
            <Button type="submit" size="lg" disabled={savingSite}>
              {savingSite ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Enregistrer les paramètres du site
            </Button>
          </div>
        </form>
      ) : (
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card px-5 py-4 shadow-soft">
            <div className="flex items-center gap-3">
              {enabled && publicKey ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              ) : (
                <AlertCircle className="h-5 w-5 text-amber-500" />
              )}
              <div>
                <p className="text-sm font-bold">
                  Statut du module Ikeepay :{' '}
                  {enabled && publicKey ? 'Actif et opérationnel' : 'Inactif ou non configuré'}
                </p>
                <p className="text-xs text-muted-foreground">
                  Utilisé pour les achats de la boutique et la billetterie concert.
                </p>
              </div>
            </div>

            <Badge variant={enabled && publicKey ? 'success' : 'warning'}>
              {enabled && publicKey ? 'Activé' : 'À configurer'}
            </Badge>
          </div>

          <form onSubmit={handleSaveIkeepay} className="space-y-5">
            <FormSection
              icon={KeyRound}
              title="Clés API Ikeepay"
              description="Récupérez votre clé publique (pk_...) et votre clé secrète (sk_...) depuis votre dashboard Ikeepay."
            >
              <Checkbox
                id="ikp-enabled"
                label="Activer le paiement Ikeepay"
                description="Affiche et active Ikeepay Inline Checkout pour les clients (boutique et billets concert)"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
              />

              <div>
                <Label htmlFor="ikp-pk">Clé Publique (Public Key) *</Label>
                <Input
                  id="ikp-pk"
                  className="mt-1.5 font-mono text-sm"
                  placeholder="pk_live_..."
                  value={publicKey}
                  onChange={(e) => setPublicKey(e.target.value)}
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="ikp-sk">Clé Secrète (Secret Key)</Label>
                  {hasSecretKey ? (
                    <Badge variant="mint" className="font-mono text-[11px]">
                      Enregistrée : {secretKeyMasked}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">Aucune clé enregistrée</span>
                  )}
                </div>
                <div className="relative mt-1.5">
                  <Input
                    id="ikp-sk"
                    type={showSecret ? 'text' : 'password'}
                    className="pr-10 font-mono text-sm"
                    placeholder={
                      hasSecretKey
                        ? 'Laisser vide pour conserver la clé actuelle'
                        : 'sk_live_...'
                    }
                    value={secretKey}
                    onChange={(e) => setSecretKey(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret((v) => !v)}
                    aria-label={showSecret ? 'Masquer' : 'Afficher'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Utilisée côté serveur pour la vérification via{' '}
                  <code>https://api.ikeepay.com/checkout-verify/:reference</code>. Jamais exposée au
                  navigateur.
                </p>
              </div>

              <div className="max-w-xs">
                <Label htmlFor="ikp-currency">Devise de facturation</Label>
                <Select
                  id="ikp-currency"
                  className="mt-1.5"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  <option value="XOF">XOF (FCFA — Afrique de l’Ouest)</option>
                  <option value="XAF">XAF (FCFA — Afrique Centrale)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                </Select>
              </div>
            </FormSection>

            <div className="flex justify-end">
              <Button type="submit" size="lg" disabled={savingIkp}>
                {savingIkp ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Enregistrer les clés Ikeepay
              </Button>
            </div>
          </form>

          <FormSection
            icon={Webhook}
            title="Lien Webhook à configurer dans Ikeepay"
            description="Copiez cette URL dans votre espace marchand Ikeepay (section Webhooks / Notification URL) pour confirmer automatiquement chaque paiement."
          >
            <div className="flex flex-wrap items-center gap-2">
              <Input
                readOnly
                value={webhookUrl}
                className="flex-1 bg-muted/50 font-mono text-xs sm:text-sm"
              />
              <Button type="button" variant="outline" onClick={handleCopyWebhook}>
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied ? 'Copié' : 'Copier'}
              </Button>
            </div>

            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-xs text-muted-foreground">
              <p className="flex items-center gap-1.5 font-semibold text-foreground">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Fonctionnement automatique
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-4">
                <li>
                  Méthode HTTP : <strong>POST</strong> (JSON avec <code>event: "payment.success"</code>
                  , <code>ikeepay_ref</code>, <code>order_id</code>, <code>amount</code>,{' '}
                  <code>status</code>).
                </li>
                <li>
                  Dès réception ou retour du checkout inline, le serveur vérifie la transaction auprès
                  de <code>https://api.ikeepay.com/checkout-verify/:reference</code> avant de marquer
                  la commande ou le billet comme <strong>Payé</strong>.
                </li>
              </ul>
            </div>
          </FormSection>
        </div>
      )}
    </div>
  );
}
