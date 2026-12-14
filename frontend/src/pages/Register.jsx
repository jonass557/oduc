import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus, Loader2, CheckCircle2, Sparkles, Truck, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const registerSchema = z
  .object({
    firstName: z.string().min(2, 'Le prénom est requis'),
    lastName: z.string().min(2, 'Le nom est requis'),
    email: z.string().email('Email invalide'),
    phone: z.string().optional(),
    password: z.string().min(6, 'Au moins 6 caractères'),
    confirmPassword: z.string().min(6, 'Confirmez le mot de passe'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  });

const PERKS = [
  { icon: Truck, text: 'Suivez l’état de vos livraisons en temps réel' },
  { icon: ShieldCheck, text: 'Un historique de commandes toujours accessible' },
  { icon: CheckCircle2, text: 'Un paiement plus rapide à chaque achat' },
];

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      await registerUser({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone || '',
        password: data.password,
      });
      toast.success('Inscription réussie', 'Bienvenue sur Oduc !');
      const from = location.state?.from?.pathname;
      navigate(from || '/dashboard');
    } catch (err) {
      toast.error('Inscription impossible', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-border/70 bg-card shadow-soft lg:grid-cols-2">
        <div className="relative hidden overflow-hidden bg-brand-900 p-10 text-white lg:block">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
          <div className="animate-aurora pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-brand-500/30 blur-3xl" />
          <div className="animate-float-slow pointer-events-none absolute -right-10 bottom-0 h-56 w-56 rounded-full bg-accent/20 blur-3xl" />

          <div className="relative flex h-full flex-col">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm font-semibold">
              <Sparkles className="h-4 w-4" /> Nouveau chez Oduc
            </span>
            <h2 className="mt-6 text-3xl font-black leading-tight tracking-tight">
              Créez votre compte en un instant
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-brand-100/80">
              Quelques informations suffisent pour profiter de tous les avantages de la plateforme.
            </p>

            <ul className="mt-8 space-y-4">
              {PERKS.map((perk) => (
                <li key={perk.text} className="flex items-start gap-3 text-sm text-brand-100/90">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10">
                    <perk.icon className="h-4 w-4 text-accent" />
                  </span>
                  {perk.text}
                </li>
              ))}
            </ul>

            <div className="mt-auto pt-10 text-xs text-brand-100/60">
              © {new Date().getFullYear()} Oduc — Services &amp; boutique
            </div>
          </div>
        </div>

        <div className="p-8 sm:p-10">
          <div className="text-center lg:text-left">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand lg:mx-0">
              <UserPlus className="h-6 w-6" />
            </span>
            <h1 className="mt-5 text-2xl font-black tracking-tight">Créer un compte</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Suivez vos commandes plus facilement.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Prénom</Label>
                <Input className="mt-1.5" placeholder="Jean" {...register('firstName')} />
                {errors.firstName && (
                  <p className="mt-1 text-xs text-destructive">{errors.firstName.message}</p>
                )}
              </div>
              <div>
                <Label>Nom</Label>
                <Input className="mt-1.5" placeholder="Kouassi" {...register('lastName')} />
                {errors.lastName && (
                  <p className="mt-1 text-xs text-destructive">{errors.lastName.message}</p>
                )}
              </div>
            </div>
            <div>
              <Label>Email</Label>
              <Input className="mt-1.5" type="email" placeholder="vous@email.com" {...register('email')} />
              {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <div>
              <Label>Téléphone (optionnel)</Label>
              <Input className="mt-1.5" placeholder="07 00 00 00 00" {...register('phone')} />
            </div>
            <div>
              <Label>Mot de passe</Label>
              <Input className="mt-1.5" type="password" placeholder="••••••••" {...register('password')} />
              {errors.password && (
                <p className="mt-1 text-xs text-destructive">{errors.password.message}</p>
              )}
            </div>
            <div>
              <Label>Confirmer le mot de passe</Label>
              <Input
                className="mt-1.5"
                type="password"
                placeholder="••••••••"
                {...register('confirmPassword')}
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-destructive">{errors.confirmPassword.message}</p>
              )}
            </div>
            <Button size="lg" className="w-full" type="submit" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'S’inscrire'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Déjà un compte ?{' '}
            <Link to="/connexion" className="font-semibold text-primary hover:underline">
              Se connecter
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
