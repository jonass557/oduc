import { useEffect, useState } from 'react';
import { X, UserPlus, LogIn, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

/**
 * Fenêtre d'inscription / connexion affichée avant la confirmation et le paiement
 * d'une commande ou d'un billet lorsque l'utilisateur n'est pas encore connecté.
 */
export default function AuthRequiredModal({
  open,
  initialValues = {},
  onClose,
  onAuthenticated,
}) {
  const { login, register } = useAuth();
  const toast = useToast();

  const [mode, setMode] = useState('register');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Formulaire inscription
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  // Formulaire connexion
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    const parts = String(initialValues.fullName || '').trim().split(/\s+/).filter(Boolean);
    setFirstName((prev) => prev || parts[0] || '');
    setLastName((prev) => prev || parts.slice(1).join(' ') || '');
    setRegEmail((prev) => prev || initialValues.email || '');
    setRegPhone((prev) => prev || initialValues.phone || '');
    setLoginEmail((prev) => prev || initialValues.email || '');
  }, [open, initialValues.fullName, initialValues.email, initialValues.phone]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (firstName.trim().length < 2 || lastName.trim().length < 2) {
      setError('Prénom et nom doivent contenir au moins 2 caractères.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setError('Adresse email invalide.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        password: regPassword,
      });
      toast.success('Compte créé et connecté !', `Bienvenue ${user.firstName}`);
      onAuthenticated?.(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!loginEmail.trim() || !loginPassword) {
      setError('Veuillez saisir votre email et votre mot de passe.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(loginEmail.trim(), loginPassword);
      toast.success('Connexion réussie !', `Bienvenue ${user.firstName}`);
      onAuthenticated?.(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[65] flex items-center justify-center p-4">
      <div
        className="animate-fade-in fixed inset-0 bg-brand-900/75 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="animate-scale-in relative z-10 max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-border bg-card p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="pr-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
            <ShieldCheck className="h-3.5 w-3.5" /> Étape requise avant paiement
          </span>
          <h3 className="mt-3 text-xl font-black tracking-tight">
            Créez votre compte ou connectez-vous
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Pour confirmer et payer votre achat en toute sécurité, connectez-vous à votre espace
            client Oduc.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all',
              mode === 'register'
                ? 'bg-background text-primary shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <UserPlus className="h-3.5 w-3.5" /> Créer un compte
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all',
              mode === 'login'
                ? 'bg-background text-primary shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <LogIn className="h-3.5 w-3.5" /> Se connecter
          </button>
        </div>

        {error ? (
          <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive">
            {error}
          </div>
        ) : null}

        {mode === 'register' ? (
          <form onSubmit={handleRegister} className="mt-5 space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="auth-fn">Prénom *</Label>
                <Input
                  id="auth-fn"
                  className="mt-1"
                  placeholder="Awa"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label htmlFor="auth-ln">Nom *</Label>
                <Input
                  id="auth-ln"
                  className="mt-1"
                  placeholder="Traoré"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="auth-reg-email">Email *</Label>
              <Input
                id="auth-reg-email"
                type="email"
                className="mt-1"
                placeholder="vous@email.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <Label htmlFor="auth-reg-phone">Téléphone *</Label>
              <Input
                id="auth-reg-phone"
                className="mt-1"
                placeholder="07 00 00 00 00"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                required
              />
            </div>

            <div>
              <Label htmlFor="auth-reg-pwd">Mot de passe (min. 6 caractères) *</Label>
              <Input
                id="auth-reg-pwd"
                type="password"
                className="mt-1"
                placeholder="••••••••"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" size="lg" className="mt-2 w-full" disabled={submitting}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <UserPlus className="h-4 w-4" />
                  Créer mon compte et continuer le paiement
                </>
              )}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <Label htmlFor="auth-log-email">Email *</Label>
              <Input
                id="auth-log-email"
                type="email"
                className="mt-1"
                placeholder="vous@email.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <Label htmlFor="auth-log-pwd">Mot de passe *</Label>
              <Input
                id="auth-log-pwd"
                type="password"
                className="mt-1"
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  Me connecter et continuer le paiement
                </>
              )}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
