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

function getWebhookUrl(provider = 'sebpay') {
  const apiUrl = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (/^https?:\/\//i.test(apiUrl)) {
    const base = /\/api$/i.test(apiUrl) ? apiUrl : `${apiUrl}/api`;
    return `${base}/webhooks/${provider}`;
  }
  return `https://oduc-api.onrender.com/api/webhooks/${provider}`;
}

export default function AdminSettings() {
  const toast = useToast();
  const { refreshSiteSettings } = useSiteSettings();
  const logoInputRef = useRef(null);

  const [tab, setTab] = useState('site');
  const [loading, setLoading] = useState(true);
  const [savingSite, setSavingSite] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savingInline, setSavingInline] = useState(false);
  const [savingSeb, setSavingSeb] = useState(false);
  const [savingSmtp, setSavingSmtp] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState('');
  const [showInlineSecret, setShowInlineSecret] = useState(false);
  const [showSebSecret, setShowSebSecret] = useState(false);
  const [showSebWebhookSecret, setShowSebWebhookSecret] = useState(false);
  const [showSmtpPass, setShowSmtpPass] = useState(false);

  // Paramètres généraux du site (logo, contact, WhatsApp)
  const [logoUrl, setLogoUrl] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [contactEmail, setContactEmail] = useState('contact@oduc.com');
  const [address, setAddress] = useState('Abidjan, Côte d’Ivoire');
  const [hours, setHours] = useState('Lun – Sam : 8h – 18h');
  const [contactDestination, setContactDestination] = useState('email');

  // Paramètres Passerelle Paiement Inline (Mobile Money Multi-pays)
  const [inlineEnabled, setInlineEnabled] = useState(false);
  const [inlinePublicKey, setInlinePublicKey] = useState('');
  const [inlineSecretKey, setInlineSecretKey] = useState('');
  const [inlineSecretKeyMasked, setInlineSecretKeyMasked] = useState('');
  const [inlineHasSecretKey, setInlineHasSecretKey] = useState(false);
  const [inlineCurrency, setInlineCurrency] = useState('XOF');

  // Paramètres SEBPAY
  const [sebEnabled, setSebEnabled] = useState(false);
  const [sebPublicKey, setSebPublicKey] = useState('');
  const [sebSecretKey, setSebSecretKey] = useState('');
  const [sebSecretKeyMasked, setSebSecretKeyMasked] = useState('');
  const [sebHasSecretKey, setSebHasSecretKey] = useState(false);
  const [sebWebhookSecret, setSebWebhookSecret] = useState('');
  const [sebWebhookSecretMasked, setSebWebhookSecretMasked] = useState('');
  const [sebHasWebhookSecret, setSebHasWebhookSecret] = useState(false);
  const [sebCurrency, setSebCurrency] = useState('XOF');

  // Paramètres SMTP (envoi billets PDF)
  const [smtpEnabled, setSmtpEnabled] = useState(false);
  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [smtpPassMasked, setSmtpPassMasked] = useState('');
  const [smtpHasPass, setSmtpHasPass] = useState(false);
  const [smtpFromName, setSmtpFromName] = useState('Oduc Billetterie');
  const [smtpFromEmail, setSmtpFromEmail] = useState('');

  const [cloudinaryActive, setCloudinaryActive] = useState(null);

  const sebpayWebhookUrl = getWebhookUrl('sebpay');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [siteRes, inlineRes, sebRes, smtpRes, healthRes] = await Promise.all([
        api.get('/settings/site'),
        api.get('/settings/inline-gateway').catch(() => ({ data: { data: { inlineGateway: {} } } })),
        api.get('/settings/sebpay'),
        api.get('/settings/smtp').catch(() => ({ data: { data: { smtp: {} } } })),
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

      const inl = inlineRes.data.data.inlineGateway || {};
      setInlineEnabled(Boolean(inl.enabled));
      setInlinePublicKey(inl.publicKey || '');
      setInlineSecretKeyMasked(inl.secretKeyMasked || '');
      setInlineHasSecretKey(Boolean(inl.hasSecretKey));
      setInlineCurrency(inl.currency || 'XOF');
      setInlineSecretKey('');

      const seb = sebRes.data.data.sebpay || {};
      setSebEnabled(Boolean(seb.enabled));
      setSebPublicKey(seb.publicKey || '');
      setSebSecretKeyMasked(seb.secretKeyMasked || '');
      setSebHasSecretKey(Boolean(seb.hasSecretKey));
      setSebWebhookSecretMasked(seb.webhookSecretMasked || '');
      setSebHasWebhookSecret(Boolean(seb.hasWebhookSecret));
      setSebCurrency(seb.currency || 'XOF');
      setSebSecretKey('');
      setSebWebhookSecret('');

      const smtp = smtpRes.data.data.smtp || {};
      setSmtpEnabled(Boolean(smtp.enabled));
      setSmtpHost(smtp.host || '');
      setSmtpPort(smtp.port || 587);
      setSmtpSecure(Boolean(smtp.secure));
      setSmtpUser(smtp.user || '');
      setSmtpPassMasked(smtp.passMasked || '');
      setSmtpHasPass(Boolean(smtp.hasPass));
      setSmtpFromName(smtp.fromName || 'Oduc Billetterie');
      setSmtpFromEmail(smtp.fromEmail || '');
      setSmtpPass('');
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

  const handleSaveInlineGateway = async (e) => {
    e.preventDefault();
    if (inlineEnabled && !inlinePublicKey.trim()) {
      toast.error('Clé publique requise', 'Veuillez saisir votre clé publique (pk_...).');
      return;
    }

    setSavingInline(true);
    try {
      const payload = {
        enabled: inlineEnabled,
        publicKey: inlinePublicKey.trim(),
        currency: inlineCurrency,
      };
      if (inlineSecretKey.trim()) payload.secretKey = inlineSecretKey.trim();

      const res = await api.put('/settings/inline-gateway', payload);
      const inl = res.data.data.inlineGateway || {};
      setInlineEnabled(Boolean(inl.enabled));
      setInlinePublicKey(inl.publicKey || '');
      setInlineSecretKeyMasked(inl.secretKeyMasked || '');
      setInlineHasSecretKey(Boolean(inl.hasSecretKey));
      setInlineCurrency(inl.currency || 'XOF');
      setInlineSecretKey('');
      toast.success('Paramètres passerelle Mobile Money enregistrés');
    } catch (err) {
      toast.error('Enregistrement impossible', err.message);
    } finally {
      setSavingInline(false);
    }
  };

  const handleSaveSebpay = async (e) => {
    e.preventDefault();
    if (sebEnabled && (!sebPublicKey.trim() || (!sebHasSecretKey && !sebSecretKey.trim()))) {
      toast.error(
        'Clés API requises',
        'Renseignez la clé publique (pk_...) et la clé secrète (sk_...) SEBPAY.'
      );
      return;
    }

    setSavingSeb(true);
    try {
      const payload = {
        enabled: sebEnabled,
        publicKey: sebPublicKey.trim(),
        currency: sebCurrency,
      };
      if (sebSecretKey.trim()) payload.secretKey = sebSecretKey.trim();
      if (sebWebhookSecret.trim()) payload.webhookSecret = sebWebhookSecret.trim();

      const res = await api.put('/settings/sebpay', payload);
      const seb = res.data.data.sebpay;
      setSebEnabled(Boolean(seb.enabled));
      setSebPublicKey(seb.publicKey || '');
      setSebSecretKeyMasked(seb.secretKeyMasked || '');
      setSebHasSecretKey(Boolean(seb.hasSecretKey));
      setSebWebhookSecretMasked(seb.webhookSecretMasked || '');
      setSebHasWebhookSecret(Boolean(seb.hasWebhookSecret));
      setSebCurrency(seb.currency || 'XOF');
      setSebSecretKey('');
      setSebWebhookSecret('');

      toast.success('Paramètres SEBPAY enregistrés');
    } catch (err) {
      toast.error('Enregistrement impossible', err.message);
    } finally {
      setSavingSeb(false);
    }
  };

  const handleSaveSmtp = async (e) => {
    e.preventDefault();
    if (smtpEnabled && (!smtpHost.trim() || !smtpUser.trim() || (!smtpHasPass && !smtpPass.trim()))) {
      toast.error(
        'Configuration SMTP incomplète',
        'Renseignez le serveur SMTP, l’identifiant et le mot de passe.'
      );
      return;
    }

    setSavingSmtp(true);
    try {
      const payload = {
        enabled: smtpEnabled,
        host: smtpHost.trim(),
        port: Number(smtpPort) || 587,
        secure: smtpSecure,
        user: smtpUser.trim(),
        fromName: smtpFromName.trim(),
        fromEmail: smtpFromEmail.trim(),
      };
      if (smtpPass.trim()) payload.pass = smtpPass.trim();

      const res = await api.put('/settings/smtp', payload);
      const smtp = res.data.data.smtp;
      setSmtpEnabled(Boolean(smtp.enabled));
      setSmtpHost(smtp.host || '');
      setSmtpPort(smtp.port || 587);
      setSmtpSecure(Boolean(smtp.secure));
      setSmtpUser(smtp.user || '');
      setSmtpPassMasked(smtp.passMasked || '');
      setSmtpHasPass(Boolean(smtp.hasPass));
      setSmtpFromName(smtp.fromName || 'Oduc Billetterie');
      setSmtpFromEmail(smtp.fromEmail || '');
      setSmtpPass('');
      toast.success('Paramètres email (SMTP) enregistrés');
    } catch (err) {
      toast.error('Enregistrement impossible', err.message);
    } finally {
      setSavingSmtp(false);
    }
  };

  const handleCopyWebhook = async (url, key) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(key);
      toast.success('URL Webhook copiée');
      setTimeout(() => setCopied(''), 2000);
    } catch {
      toast.error('Copie impossible');
    }
  };

  return (
    <div className="space-y-6 pb-6">
      <AdminPageHeader
        icon={SettingsIcon}
        title="Paramètres du site & Paiements"
        description="Modifiez le logo, les coordonnées de contact, la passerelle SEBPAY et l’envoi automatique des billets PDF par e-mail."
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
          onClick={() => setTab('inline')}
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all',
            tab === 'inline'
              ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
              : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary'
          )}
        >
          <KeyRound className="h-3.5 w-3.5" />
          Passerelle Mobile Money
          {inlineEnabled ? (
            <span className="ml-1 h-2 w-2 rounded-full bg-emerald-400" title="Actif" />
          ) : null}
        </button>
        <button
          type="button"
          onClick={() => setTab('sebpay')}
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all',
            tab === 'sebpay'
              ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
              : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary'
          )}
        >
          <KeyRound className="h-3.5 w-3.5" />
          Paiement SEBPAY
          {sebEnabled ? (
            <span className="ml-1 h-2 w-2 rounded-full bg-emerald-400" title="Actif" />
          ) : null}
        </button>
        <button
          type="button"
          onClick={() => setTab('smtp')}
          className={cn(
            'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all',
            tab === 'smtp'
              ? 'border-transparent bg-gradient-to-br from-brand-500 to-brand-600 text-white shadow-brand'
              : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary'
          )}
        >
          <Mail className="h-3.5 w-3.5" />
          Email &amp; Billets PDF
          {smtpEnabled ? (
            <span className="ml-1 h-2 w-2 rounded-full bg-emerald-400" title="Actif" />
          ) : null}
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
      ) : tab === 'inline' ? (
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card px-5 py-4 shadow-soft">
            <div className="flex items-center gap-3">
              {inlineEnabled && inlinePublicKey ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              ) : (
                <AlertCircle className="h-5 w-5 text-amber-500" />
              )}
              <div>
                <p className="text-sm font-bold">
                  Passerelle Mobile Money (Multi-pays) :{' '}
                  {inlineEnabled && inlinePublicKey ? 'Active et opérationnelle' : 'Désactivée'}
                </p>
                <p className="text-xs text-muted-foreground">
                  Ouvre la fenêtre de sélection du pays, des opérateurs Mobile Money et la validation sécurisée.
                </p>
              </div>
            </div>
            <Badge variant={inlineEnabled && inlinePublicKey ? 'success' : 'warning'}>
              {inlineEnabled && inlinePublicKey ? 'Activée' : 'Désactivée'}
            </Badge>
          </div>

          <form onSubmit={handleSaveInlineGateway} className="space-y-5">
            <FormSection
              icon={KeyRound}
              title="Clés API Passerelle Mobile Money"
              description="Configurez votre clé publique (pk_...) et votre clé secrète (sk_...) pour activer le tunnel multi-pays."
            >
              <Checkbox
                id="inl-enabled"
                label="Activer la passerelle Mobile Money multi-pays"
                description="Ouvre le tunnel de sélection du pays et de paiement au clic sur « Effectuer le paiement »"
                checked={inlineEnabled}
                onChange={(e) => setInlineEnabled(e.target.checked)}
              />

              <div>
                <Label htmlFor="inl-pk">Clé Publique (Public Key) *</Label>
                <Input
                  id="inl-pk"
                  className="mt-1.5 font-mono text-sm"
                  placeholder="pk_live_..."
                  value={inlinePublicKey}
                  onChange={(e) => setInlinePublicKey(e.target.value)}
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="inl-sk">Clé Secrète (Secret Key)</Label>
                  {inlineHasSecretKey ? (
                    <Badge variant="mint" className="font-mono text-[11px]">
                      Enregistrée : {inlineSecretKeyMasked}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">Aucune clé enregistrée</span>
                  )}
                </div>
                <div className="relative mt-1.5">
                  <Input
                    id="inl-sk"
                    type={showInlineSecret ? 'text' : 'password'}
                    className="pr-10 font-mono text-sm"
                    placeholder={
                      inlineHasSecretKey ? 'Laisser vide pour conserver la clé actuelle' : 'sk_live_...'
                    }
                    value={inlineSecretKey}
                    onChange={(e) => setInlineSecretKey(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowInlineSecret((v) => !v)}
                    aria-label={showInlineSecret ? 'Masquer' : 'Afficher'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showInlineSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="max-w-xs">
                <Label htmlFor="inl-currency">Devise</Label>
                <Select
                  id="inl-currency"
                  className="mt-1.5"
                  value={inlineCurrency}
                  onChange={(e) => setInlineCurrency(e.target.value)}
                >
                  <option value="XAF">XAF (FCFA — Afrique Centrale)</option>
                  <option value="XOF">XOF (FCFA — Afrique de l’Ouest)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                </Select>
              </div>
            </FormSection>

            <div className="flex justify-end">
              <Button type="submit" size="lg" disabled={savingInline}>
                {savingInline ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Enregistrer les clés API
              </Button>
            </div>
          </form>
        </div>
      ) : tab === 'sebpay' ? (
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card px-5 py-4 shadow-soft">
            <div className="flex items-center gap-3">
              {sebEnabled && sebPublicKey && sebHasSecretKey ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              ) : (
                <AlertCircle className="h-5 w-5 text-amber-500" />
              )}
              <div>
                <p className="text-sm font-bold">
                  Statut SEBPAY :{' '}
                  {sebEnabled && sebPublicKey && sebHasSecretKey
                    ? 'Actif et opérationnel'
                    : sebEnabled
                      ? 'Clés API incomplètes'
                      : 'Désactivé'}
                </p>
                <p className="text-xs text-muted-foreground">
                  Passerelle active :{' '}
                  <strong>
                    {sebEnabled ? 'SEBPAY (Paiement Mobile Money en ligne)' : 'Mobile Money Direct'}
                  </strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {sebPublicKey ? (
                <Badge variant="mint">
                  {sebPublicKey.startsWith('pk_test_') ? 'Mode Sandbox' : 'Mode Live'}
                </Badge>
              ) : null}
              <Badge variant={sebEnabled && sebPublicKey && sebHasSecretKey ? 'success' : 'warning'}>
                {sebEnabled ? 'Activé' : 'Désactivé'}
              </Badge>
            </div>
          </div>

          <form onSubmit={handleSaveSebpay} className="space-y-5">
            <FormSection
              icon={KeyRound}
              title="Clés API SEBPAY (v2)"
              description="Insérez vos clés depuis votre tableau de bord SEBPAY (app.sebpay.africa). Les clés pk_test_ utilisent automatiquement la Sandbox ; pk_live_ utilisent la Production."
            >
              <div className="space-y-3">
                <Checkbox
                  id="seb-enabled"
                  label="Activer le paiement SEBPAY (Mobile Money)"
                  description="Active le checkout hébergé SEBPAY pour tous les achats (boutique et billetterie concert)"
                  checked={sebEnabled}
                  onChange={(e) => setSebEnabled(e.target.checked)}
                />
              </div>

              <div>
                <Label htmlFor="seb-pk">Clé Publique SEBPAY (X-Public-Key) *</Label>
                <Input
                  id="seb-pk"
                  className="mt-1.5 font-mono text-sm"
                  placeholder="pk_live_... ou pk_test_..."
                  value={sebPublicKey}
                  onChange={(e) => setSebPublicKey(e.target.value)}
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="seb-sk">Clé Secrète SEBPAY (X-Secret-Key) *</Label>
                  {sebHasSecretKey ? (
                    <Badge variant="mint" className="font-mono text-[11px]">
                      Enregistrée : {sebSecretKeyMasked}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">Aucune clé enregistrée</span>
                  )}
                </div>
                <div className="relative mt-1.5">
                  <Input
                    id="seb-sk"
                    type={showSebSecret ? 'text' : 'password'}
                    className="pr-10 font-mono text-sm"
                    placeholder={
                      sebHasSecretKey
                        ? 'Laisser vide pour conserver la clé actuelle'
                        : 'sk_live_... ou sk_test_...'
                    }
                    value={sebSecretKey}
                    onChange={(e) => setSebSecretKey(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowSebSecret((v) => !v)}
                    aria-label={showSebSecret ? 'Masquer' : 'Afficher'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showSebSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Utilisée uniquement côté serveur pour créer et vérifier les sessions{' '}
                  <code>/checkout/sessions</code>. Jamais exposée au navigateur.
                </p>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="seb-wh">Secret de signature Webhook (optionnel)</Label>
                  {sebHasWebhookSecret ? (
                    <Badge variant="mint" className="font-mono text-[11px]">
                      Enregistré : {sebWebhookSecretMasked}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">Non défini</span>
                  )}
                </div>
                <div className="relative mt-1.5">
                  <Input
                    id="seb-wh"
                    type={showSebWebhookSecret ? 'text' : 'password'}
                    className="pr-10 font-mono text-sm"
                    placeholder={
                      sebHasWebhookSecret
                        ? 'Laisser vide pour conserver le secret actuel'
                        : 'whsec_...'
                    }
                    value={sebWebhookSecret}
                    onChange={(e) => setSebWebhookSecret(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowSebWebhookSecret((v) => !v)}
                    aria-label={showSebWebhookSecret ? 'Masquer' : 'Afficher'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showSebWebhookSecret ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Permet de vérifier l’en-tête HMAC-SHA256{' '}
                  <code>X-SebPay-Webhook-Signature</code> sur votre webhook.
                </p>
              </div>

              <div className="max-w-xs">
                <Label htmlFor="seb-currency">Devise</Label>
                <Select
                  id="seb-currency"
                  className="mt-1.5"
                  value={sebCurrency}
                  onChange={(e) => setSebCurrency(e.target.value)}
                >
                  <option value="XOF">XOF (FCFA — UEMOA)</option>
                  <option value="XAF">XAF (FCFA — CEMAC)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="USD">USD ($)</option>
                </Select>
              </div>
            </FormSection>

            <div className="flex justify-end">
              <Button type="submit" size="lg" disabled={savingSeb}>
                {savingSeb ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Enregistrer les paramètres SEBPAY
              </Button>
            </div>
          </form>

          <FormSection
            icon={Webhook}
            title="Lien Webhook à configurer dans SEBPAY"
            description="URL de notification (callback_url) envoyée automatiquement lors de chaque paiement et configurable dans votre espace SEBPAY."
          >
            <div className="flex flex-wrap items-center gap-2">
              <Input
                readOnly
                value={sebpayWebhookUrl}
                className="flex-1 bg-muted/50 font-mono text-xs sm:text-sm"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => handleCopyWebhook(sebpayWebhookUrl, 'sebpay')}
              >
                {copied === 'sebpay' ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied === 'sebpay' ? 'Copié' : 'Copier'}
              </Button>
            </div>
          </FormSection>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card px-5 py-4 shadow-soft">
            <div className="flex items-center gap-3">
              {smtpEnabled && smtpHost && smtpUser && smtpHasPass ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              ) : (
                <AlertCircle className="h-5 w-5 text-amber-500" />
              )}
              <div>
                <p className="text-sm font-bold">
                  Envoi automatique des billets PDF par email :{' '}
                  {smtpEnabled && smtpHost && smtpUser && smtpHasPass
                    ? 'Actif et opérationnel'
                    : smtpEnabled
                      ? 'Configuration SMTP incomplète'
                      : 'Désactivé'}
                </p>
                <p className="text-xs text-muted-foreground">
                  Dès qu’un client paie son billet, le PDF est envoyé automatiquement à son adresse email.
                </p>
              </div>
            </div>
            <Badge variant={smtpEnabled && smtpHost && smtpUser && smtpHasPass ? 'success' : 'warning'}>
              {smtpEnabled ? 'Activé' : 'Désactivé'}
            </Badge>
          </div>

          <form onSubmit={handleSaveSmtp} className="space-y-5">
            <FormSection
              icon={Mail}
              title="Serveur SMTP d’envoi des billets PDF"
              description="Configurez votre compte SMTP (Gmail avec mot de passe d’application, Brevo, Hostinger, Resend SMTP…) ou utilisez les variables SMTP_* sur Render."
            >
              <Checkbox
                id="smtp-enabled"
                label="Activer l’envoi immédiat des billets PDF par e-mail"
                description="Joindre le billet PDF officiel dès confirmation du paiement Mobile Money"
                checked={smtpEnabled}
                onChange={(e) => setSmtpEnabled(e.target.checked)}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="smtp-host">Hôte SMTP *</Label>
                  <Input
                    id="smtp-host"
                    className="mt-1.5 font-mono text-sm"
                    placeholder="smtp.gmail.com"
                    value={smtpHost}
                    onChange={(e) => setSmtpHost(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="smtp-port">Port *</Label>
                  <Input
                    id="smtp-port"
                    type="number"
                    className="mt-1.5 font-mono text-sm"
                    placeholder="587"
                    value={smtpPort}
                    onChange={(e) => setSmtpPort(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="smtp-user">Utilisateur / Email SMTP *</Label>
                  <Input
                    id="smtp-user"
                    className="mt-1.5 font-mono text-sm"
                    placeholder="billetterie@oduc.com"
                    value={smtpUser}
                    onChange={(e) => setSmtpUser(e.target.value)}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="smtp-pass">Mot de passe SMTP *</Label>
                    {smtpHasPass ? (
                      <Badge variant="mint" className="font-mono text-[10px]">
                        {smtpPassMasked}
                      </Badge>
                    ) : null}
                  </div>
                  <div className="relative mt-1.5">
                    <Input
                      id="smtp-pass"
                      type={showSmtpPass ? 'text' : 'password'}
                      className="pr-10 font-mono text-sm"
                      placeholder={smtpHasPass ? 'Laisser vide pour conserver' : 'Mot de passe app'}
                      value={smtpPass}
                      onChange={(e) => setSmtpPass(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowSmtpPass((v) => !v)}
                      aria-label={showSmtpPass ? 'Masquer' : 'Afficher'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showSmtpPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <Label htmlFor="smtp-from-name">Nom d’expéditeur</Label>
                  <Input
                    id="smtp-from-name"
                    className="mt-1.5"
                    placeholder="Oduc Billetterie"
                    value={smtpFromName}
                    onChange={(e) => setSmtpFromName(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="smtp-from-email">Email expéditeur (From)</Label>
                  <Input
                    id="smtp-from-email"
                    type="email"
                    className="mt-1.5"
                    placeholder="no-reply@oduc.com"
                    value={smtpFromEmail}
                    onChange={(e) => setSmtpFromEmail(e.target.value)}
                  />
                </div>
              </div>

              <Checkbox
                id="smtp-secure"
                label="Connexion TLS/SSL directe (port 465)"
                description="Laissez décoché pour STARTTLS sur le port 587"
                checked={smtpSecure}
                onChange={(e) => setSmtpSecure(e.target.checked)}
              />
            </FormSection>

            <div className="flex justify-end">
              <Button type="submit" size="lg" disabled={savingSmtp}>
                {savingSmtp ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Enregistrer les paramètres Email
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
