import { useCallback, useEffect, useState } from 'react';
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
} from 'lucide-react';
import api from '@/lib/api';
import { useToast } from '@/components/ui/toast';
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

function getWebhookUrl() {
  const apiUrl = String(import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
  if (/^https?:\/\//i.test(apiUrl)) {
    return `${apiUrl}/webhooks/ikeepay`;
  }
  return 'https://oduc-api.onrender.com/api/webhooks/ikeepay';
}

export default function AdminSettings() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  const [enabled, setEnabled] = useState(false);
  const [publicKey, setPublicKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [secretKeyMasked, setSecretKeyMasked] = useState('');
  const [hasSecretKey, setHasSecretKey] = useState(false);
  const [currency, setCurrency] = useState('XOF');

  const webhookUrl = getWebhookUrl();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/settings/ikeepay');
      const cfg = res.data.data.ikeepay;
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

  const handleSave = async (e) => {
    e.preventDefault();
    if (enabled && !publicKey.trim()) {
      toast.error('Clé publique requise', 'Veuillez saisir votre clé publique Ikeepay (pk_...).');
      return;
    }

    setSaving(true);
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
      toast.success('Paramètres enregistrés', 'Configuration Ikeepay mise à jour.');
    } catch (err) {
      toast.error('Enregistrement impossible', err.message);
    } finally {
      setSaving(false);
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
        title="Paramètres & Paiement Ikeepay"
        description="Configurez vos clés API Ikeepay pour activer le paiement mobile en ligne sur toute la plateforme."
      />

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      ) : error ? (
        <ErrorState title="Chargement impossible" message={error} onRetry={load} />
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

          <form onSubmit={handleSave} className="space-y-5">
            <FormSection
              icon={KeyRound}
              title="Clés API Ikeepay"
              description="Récupérez votre clé publique (pk_...) et votre clé secrète (sk_...) depuis votre dashboard Ikeepay."
            >
              <Checkbox
                id="ikp-enabled"
                label="Activer le paiement Ikeepay"
                description="Affiche et active Ikeepay Inline Checkout pour les clients (boutique et tickets concert)"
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
              <Button type="submit" size="lg" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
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
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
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
                  Méthode HTTP : <strong>POST</strong> (JSON avec <code>event: "payment.success"</code>,{' '}
                  <code>ikeepay_ref</code>, <code>order_id</code>, <code>amount</code>,{' '}
                  <code>status</code>).
                </li>
                <li>
                  Dès réception ou retour du checkout inline, le serveur vérifie la transaction auprès
                  de <code>https://api.ikeepay.com/checkout-verify/:reference</code> avant de marquer
                  la commande ou le ticket comme <strong>Payé</strong>.
                </li>
              </ul>
            </div>
          </FormSection>
        </div>
      )}
    </div>
  );
}
