import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { User, Loader2, ShieldCheck, CheckCircle2, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(1, 'Le mot de passe est requis'),
});

const PERKS = [
  'Suivez vos commandes en un coup d’œil',
  'Retrouvez votre panier sur tous vos appareils',
  'Accédez plus vite au paiement',
];

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const user = await login(data.email, data.password);
      toast.success('Connexion réussie', `Bienvenue ${user.firstName}`);
      const from = location.state?.from?.pathname;
      navigate(
        user.role === 'admin' || (from && from.startsWith('/admin'))
          ? '/admin'
          : from || '/dashboard'
      );
    } catch (err) {
      toast.error('Connexion impossible', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-border/70 bg-card shadow-soft lg:grid-cols-2">
        {/* Panneau de marque */}
        <div className="relative hidden overflow-hidden bg-brand-900 p-10 text-white lg:block">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
          <div className="animate-aurora pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-brand-500/30 blur-3xl" />
          <div className="animate-float-slow pointer-events-none absolute -right-10 bottom-0 h-56 w-56 rounded-full bg-accent/20 blur-3xl" />

          <div className="relative flex h-full flex-col">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm font-semibold">
              <Sparkles className="h-4 w-4" /> Espace client
            </span>
            <h2 className="mt-6 text-3xl font-black leading-tight tracking-tight">
              Bienvenue sur votre espace Oduc
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-brand-100/80">
              Connectez-vous pour suivre vos commandes et finaliser vos achats en quelques secondes.
            </p>

            <ul className="mt-8 space-y-3">
              {PERKS.map((perk) => (
                <li key={perk} className="flex items-start gap-2.5 text-sm text-brand-100/90">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  {perk}
                </li>
              ))}
            </ul>

            <div className="mt-auto pt-10 text-xs text-brand-100/60">
              © {new Date().getFullYear()} Oduc — Services &amp; boutique
            </div>
          </div>
        </div>

        {/* Formulaire */}
        <div className="p-8 sm:p-10">
          <div className="text-center lg:text-left">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand lg:mx-0">
              <User className="h-6 w-6" />
            </span>
            <h1 className="mt-5 text-2xl font-black tracking-tight">Se connecter</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Accédez à votre compte ou au tableau de bord.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
            <div>
              <Label>Email</Label>
              <Input className="mt-1.5" type="email" placeholder="vous@email.com" {...register('email')} />
              {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <div>
              <Label>Mot de passe</Label>
              <Input
                className="mt-1.5"
                type="password"
                placeholder="••••••••"
                {...register('password')}
              />
              {errors.password && (
                <p className="mt-1 text-xs text-destructive">{errors.password.message}</p>
              )}
            </div>
            <Button size="lg" className="w-full" type="submit" disabled={submitting}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                'Se connecter'
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Pas encore de compte ?{' '}
            <Link to="/inscription" className="font-semibold text-primary hover:underline">
              Créer un compte
            </Link>
          </p>

          <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-primary/20 bg-primary/5 p-4 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            L’espace administrateur est protégé : un compte avec le rôle admin est nécessaire pour y
            accéder.
          </div>
        </div>
      </div>
    </div>
  );
}
