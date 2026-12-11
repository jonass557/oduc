import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Briefcase, Search, Loader2, Sparkles, MessageCircle } from 'lucide-react';
import api from '@/lib/api';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import PageHero from '@/components/PageHero';
import ServiceCard from '@/components/ServiceCard';
import Reveal from '@/components/Reveal';

const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || '';

export default function ServicesPage() {
  const { site } = useSiteSettings();
  const whatsappNumber = site.whatsappNumber || WHATSAPP_NUMBER;
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/services?active=true');
      setServices(res.data.data.services);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!query.trim()) return services;
    const q = query.toLowerCase();
    return services.filter(
      (service) =>
        service.name.toLowerCase().includes(q) ||
        service.shortDescription?.toLowerCase().includes(q) ||
        service.description.toLowerCase().includes(q)
    );
  }, [services, query]);

  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent('Bonjour Oduc, j’aimerais un devis.')}`
    : '/contact';

  return (
    <div>
      <PageHero
        eyebrow="Nos services"
        icon={Briefcase}
        title="Des services professionnels pour vous accompagner"
        description="Découvrez l’ensemble de nos prestations. Demandez un devis ou contactez-nous directement."
      >
        <div className="relative mx-auto max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher un service..."
            className="h-12 rounded-2xl bg-background/90 pl-10 shadow-soft"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </PageHero>

      <section className="container py-16">
        {!loading && !error && (
          <p className="mb-8 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{filtered.length}</span>{' '}
            service{filtered.length > 1 ? 's' : ''} disponible
            {filtered.length > 1 ? 's' : ''}
          </p>
        )}

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-80 rounded-2xl" />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-12 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" onClick={load}>
              <Loader2 className="mr-2 h-4 w-4" /> Réessayer
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-muted/40 p-14 text-center">
            <Briefcase className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-lg font-semibold">Aucun service trouvé</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Essayez une autre recherche ou revenez plus tard.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((service, index) => (
              <Reveal key={service._id} delay={(index % 3) * 90}>
                <ServiceCard service={service} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      <section className="container pb-20">
        <Reveal className="relative overflow-hidden rounded-3xl border border-primary/15 bg-gradient-to-br from-brand-50 via-background to-accent/30 p-8 sm:p-12">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent/40 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <span className="eyebrow">
                <Sparkles className="h-4 w-4" /> Besoin d’un devis ?
              </span>
              <h2 className="mt-4 text-2xl font-black tracking-tight sm:text-3xl">
                Parlons de votre projet
              </h2>
              <p className="mt-3 text-muted-foreground">
                Décrivez-nous votre besoin : nous revenons vers vous rapidement avec une proposition
                adaptée.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="group">
                <a href={whatsappHref} target="_blank" rel="noreferrer">
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>
              </Button>
              <Button asChild size="lg" variant="outline" className="group">
                <Link to="/contact">
                  Formulaire de contact
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
