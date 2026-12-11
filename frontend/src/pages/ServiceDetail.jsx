import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  MessageCircle,
  CheckCircle2,
  Sparkles,
  Clock,
  ShieldCheck,
  Users,
  Loader2,
} from 'lucide-react';
import api from '@/lib/api';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import Reveal from '@/components/Reveal';
import ServiceCard from '@/components/ServiceCard';
import { formatPrice } from '@/lib/utils';
import { assetUrl } from '@/lib/assetUrl';

const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || '';

const HIGHLIGHTS = [
  { icon: Sparkles, title: 'Sur mesure', text: 'Une solution adaptée à vos besoins réels.' },
  { icon: Clock, title: 'Respect des délais', text: 'Des échéances claires et tenues.' },
  { icon: ShieldCheck, title: 'Qualité garantie', text: 'Un travail soigné et vérifié.' },
  { icon: Users, title: 'Accompagnement', text: 'Un interlocuteur dédié à votre projet.' },
];

export default function ServiceDetailPage() {
  const { slug } = useParams();
  const { site } = useSiteSettings();
  const whatsappNumber = site.whatsappNumber || WHATSAPP_NUMBER;
  const [service, setService] = useState(null);
  const [others, setOthers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/services/slug/${slug}`);
      setService(res.data.data.service);
      const all = await api.get('/services?active=true');
      setOthers(
        (all.data.data.services || []).filter((item) => item.slug !== slug).slice(0, 3)
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="container py-16">
        <Skeleton className="h-6 w-40" />
        <div className="mt-6 grid gap-10 lg:grid-cols-2">
          <div className="space-y-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-48 rounded-xl" />
          </div>
          <Skeleton className="h-80 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="container py-24 text-center">
        <p className="font-semibold text-destructive">{error || 'Service introuvable'}</p>
        <Button asChild variant="outline" className="mt-5">
          <Link to="/services">
            <ArrowLeft className="mr-2 h-4 w-4" /> Retour aux services
          </Link>
        </Button>
      </div>
    );
  }

  const priceLabel = service.isPriceOnRequest
    ? 'Sur devis'
    : service.price > 0
      ? formatPrice(service.price)
      : 'Gratuit';

  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        `Bonjour, je souhaite des informations sur le service : ${service.name}`
      )}`
    : '/contact';

  return (
    <div>
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-b from-brand-50 via-background to-background" />
          <div className="animate-aurora absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-300/40 blur-3xl" />
          <div className="animate-float-slow absolute -right-20 top-0 h-80 w-80 rounded-full bg-accent/40 blur-3xl" />
        </div>

        <div className="container relative py-12 lg:py-16">
          <nav className="mb-8 flex items-center gap-2 text-sm text-muted-foreground">
            <Link to="/" className="transition-colors hover:text-primary">
              Accueil
            </Link>
            <span>/</span>
            <Link to="/services" className="transition-colors hover:text-primary">
              Services
            </Link>
            <span>/</span>
            <span className="font-medium text-foreground">{service.name}</span>
          </nav>

          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div className="animate-slide-left">
              <span className="eyebrow">
                <Briefcase className="h-4 w-4" /> Prestation professionnelle
              </span>
              <h1 className="mt-5 text-balance text-3xl font-black tracking-tight sm:text-4xl">
                {service.name}
              </h1>
              <p className="mt-5 text-pretty text-lg leading-relaxed text-muted-foreground">
                {service.shortDescription || service.description}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Badge variant="mint" className="px-4 py-1.5 text-sm font-bold">
                  {priceLabel}
                </Badge>
                <Button asChild size="lg" className="group">
                  <a href={whatsappHref} target="_blank" rel="noreferrer">
                    <MessageCircle className="h-4 w-4" />
                    Demander via WhatsApp
                  </a>
                </Button>
              </div>
            </div>

            <div className="animate-slide-right overflow-hidden rounded-3xl border border-border/70 bg-muted shadow-brand">
              {service.image ? (
                <img
                  src={assetUrl(service.image)}
                  alt={service.name}
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                />
              ) : (
                <div className="grid h-72 place-items-center bg-gradient-to-br from-brand-100 to-accent/40">
                  <Briefcase className="h-16 w-16 text-primary" />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="container grid gap-12 py-16 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Reveal>
            <h2 className="text-2xl font-black tracking-tight">Détails du service</h2>
            <p className="mt-4 whitespace-pre-line leading-relaxed text-muted-foreground">
              {service.description}
            </p>
          </Reveal>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {HIGHLIGHTS.map((item, index) => (
              <Reveal
                key={item.title}
                delay={index * 80}
                className="card-lift rounded-2xl border border-border/70 bg-card p-5 shadow-soft hover:border-primary/40"
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                  <item.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-bold">{item.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
              </Reveal>
            ))}
          </div>

          <Reveal className="mt-10 rounded-2xl border border-border/70 bg-muted/40 p-6">
            <h3 className="font-bold">Ce que comprend la prestation</h3>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                'Échange sur vos besoins',
                'Proposition détaillée',
                'Réalisation soignée',
                'Suivi après livraison',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <Reveal className="rounded-2xl border border-primary/20 bg-gradient-to-br from-brand-50 to-accent/20 p-6 shadow-soft">
            <h3 className="text-lg font-bold">Besoin d’un renseignement ?</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Contactez-nous directement : nous répondons rapidement et sans engagement.
            </p>
            <Button asChild className="mt-5 w-full">
              <a href={whatsappHref} target="_blank" rel="noreferrer">
                <MessageCircle className="mr-2 h-4 w-4" /> WhatsApp
              </a>
            </Button>
            <Button asChild variant="outline" className="mt-2 w-full">
              <Link to="/contact">Formulaire de contact</Link>
            </Button>
          </Reveal>

          <Reveal delay={100} className="rounded-2xl border border-border/70 bg-card p-6 shadow-soft">
            <h3 className="font-bold">Informations</h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Tarif</dt>
                <dd className="font-semibold text-primary">{priceLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Devis</dt>
                <dd className="font-semibold">Gratuit</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Disponibilité</dt>
                <dd className="inline-flex items-center gap-1.5 font-semibold text-emerald-600">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  Disponible
                </dd>
              </div>
            </dl>
          </Reveal>
        </aside>
      </section>

      {others.length > 0 && (
        <section className="border-t border-border/60 bg-muted/30 py-16">
          <div className="container">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-2xl font-black tracking-tight">Autres services</h2>
              <Button asChild variant="outline">
                <Link to="/services">Tout voir</Link>
              </Button>
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((item, index) => (
                <Reveal key={item._id} delay={index * 90}>
                  <ServiceCard service={item} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {!service.image && (
        <div className="container pb-10 text-center">
          <Button variant="ghost" size="sm" onClick={load} className="text-muted-foreground">
            <Loader2 className="mr-2 h-3.5 w-3.5" /> Recharger
          </Button>
        </div>
      )}
    </div>
  );
}
