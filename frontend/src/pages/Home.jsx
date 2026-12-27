import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Store,
  Briefcase,
  Package,
  Truck,
  ShieldCheck,
  Sparkles,
  Headphones,
  Star,
  CheckCircle2,
  ShoppingBag,
  CreditCard,
  Quote,
  Loader2,
  Ticket as TicketIcon,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import Reveal from '@/components/Reveal';
import CountUp from '@/components/CountUp';
import SectionHeading from '@/components/SectionHeading';
import ProductCard from '@/components/ProductCard';
import ServiceCard from '@/components/ServiceCard';
import ConcertSection from '@/components/ConcertSection';
import BannerCarousel from '@/components/BannerCarousel';

const FEATURES = [
  {
    icon: Truck,
    title: 'Livraison disponible',
    text: 'Recevez vos commandes rapidement, avec paiement à la livraison possible.',
  },
  {
    icon: CreditCard,
    title: 'Paiement flexible',
    text: 'Mobile Money ou espèces à la réception : choisissez ce qui vous convient.',
  },
  {
    icon: ShieldCheck,
    title: 'Produits garantis',
    text: 'Une sélection rigoureuse, des services professionnels et un suivi de qualité.',
  },
  {
    icon: Headphones,
    title: 'Support réactif',
    text: 'Une équipe à votre écoute par WhatsApp, email ou formulaire de contact.',
  },
];

const STEPS = [
  {
    icon: ShoppingBag,
    title: 'Choisissez',
    text: 'Parcourez notre boutique et nos services, puis ajoutez ce qui vous plaît.',
  },
  {
    icon: CreditCard,
    title: 'Commandez',
    text: 'Validez votre panier en quelques clics, avec ou sans compte.',
  },
  {
    icon: Truck,
    title: 'Recevez',
    text: 'Nous préparons votre commande et vous la livrons rapidement.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Awa T.',
    role: 'Cliente boutique',
    text: 'Commande simple, livraison rapide et produits conformes. Je recommande vraiment Oduc.',
  },
  {
    name: 'Jean K.',
    role: 'Client services',
    text: 'Notre site web a été livré dans les délais, avec un design moderne. Équipe très professionnelle.',
  },
  {
    name: 'Mariam C.',
    role: 'Cliente boutique',
    text: 'Le paiement Mobile Money est pratique et le service client répond vite. Expérience top.',
  },
];

const HOME_CACHE_KEY = 'oduc_home_cache_v1';

function readHomeCache() {
  try {
    const raw = localStorage.getItem(HOME_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeHomeCache(payload) {
  try {
    localStorage.setItem(HOME_CACHE_KEY, JSON.stringify({ ...payload, savedAt: Date.now() }));
  } catch {
    // Ignore quota / private mode storage errors
  }
}

export default function HomePage() {
  const [initialCache] = useState(() => readHomeCache());
  const [services, setServices] = useState(() => initialCache?.services || []);
  const [products, setProducts] = useState(() => initialCache?.products || []);
  const [homeBanners, setHomeBanners] = useState(() => initialCache?.homeBanners || []);
  const [concertBanners, setConcertBanners] = useState(() => initialCache?.concertBanners || []);
  const [concertTickets, setConcertTickets] = useState(() => initialCache?.concertTickets || []);
  const [counts, setCounts] = useState(
    () => initialCache?.counts || { products: 0, services: 0, categories: 0 }
  );
  const [loading, setLoading] = useState(() => !initialCache);
  const [error, setError] = useState(null);
  const [servicesError, setServicesError] = useState(null);
  const [productsError, setProductsError] = useState(null);
  const [ticketsError, setTicketsError] = useState(null);

  const load = useCallback(async ({ showSpinner = true } = {}) => {
    const hasCachedContent = Boolean(readHomeCache());
    if (showSpinner && !hasCachedContent) {
      setLoading(true);
    }
    setError(null);
    setServicesError(null);
    setProductsError(null);
    setTicketsError(null);

    try {
      try {
        const homeRes = await api.get('/home');
        const payload = homeRes.data?.data;
        if (payload && Array.isArray(payload.services) && Array.isArray(payload.products)) {
          const nextCounts = {
            products: payload.products.length,
            services: payload.services.length,
            categories: Number(payload.categoriesCount || 0),
          };
          setServices(payload.services);
          setProducts(payload.products);
          setHomeBanners(payload.homeBanners || []);
          setConcertBanners(payload.ticketBanners || []);
          setConcertTickets(payload.tickets || []);
          setCounts(nextCounts);
          writeHomeCache({
            services: payload.services,
            products: payload.products,
            homeBanners: payload.homeBanners || [],
            concertBanners: payload.ticketBanners || [],
            concertTickets: payload.tickets || [],
            counts: nextCounts,
          });
          return;
        }
      } catch {
        // Fallback vers les appels individuels (ex. ancien backend ou échec ponctuel de /home)
      }

      const [servicesRes, productsRes, categoriesRes, homeBannersRes, ticketBannersRes, ticketsRes] =
        await Promise.allSettled([
          api.get('/services?active=true'),
          api.get('/products?featured=true'),
          api.get('/categories?active=true'),
          api.get('/concert-banners?placement=home'),
          api.get('/concert-banners?placement=tickets'),
          api.get('/tickets'),
        ]);

      const allServices =
        servicesRes.status === 'fulfilled' ? servicesRes.value.data?.data?.services || [] : null;
      const featuredProducts =
        productsRes.status === 'fulfilled' ? productsRes.value.data?.data?.products || [] : null;
      const allCategories =
        categoriesRes.status === 'fulfilled' ? categoriesRes.value.data?.data?.categories || [] : null;
      const nextHomeBanners =
        homeBannersRes.status === 'fulfilled' ? homeBannersRes.value.data?.data?.banners || [] : null;
      const nextConcertBanners =
        ticketBannersRes.status === 'fulfilled'
          ? ticketBannersRes.value.data?.data?.banners || []
          : null;
      const nextTickets =
        ticketsRes.status === 'fulfilled' ? ticketsRes.value.data?.data?.tickets || [] : null;

      if (servicesRes.status === 'rejected' && !hasCachedContent) {
        setServicesError(servicesRes.reason?.message || 'Impossible de charger les services.');
      }
      if (productsRes.status === 'rejected' && !hasCachedContent) {
        const msg =
          productsRes.reason?.message || 'Impossible de charger la boutique pour le moment.';
        setProductsError(msg);
        setError(msg);
      }
      if (ticketsRes.status === 'rejected' && !hasCachedContent) {
        setTicketsError(
          ticketsRes.reason?.message || 'Impossible de charger la billetterie pour le moment.'
        );
      }

      if (allServices) setServices(allServices);
      if (featuredProducts) setProducts(featuredProducts);
      if (nextHomeBanners) setHomeBanners(nextHomeBanners);
      if (nextConcertBanners) setConcertBanners(nextConcertBanners);
      if (nextTickets) setConcertTickets(nextTickets);

      if (allServices && featuredProducts && allCategories) {
        const nextCounts = {
          products: featuredProducts.length,
          services: allServices.length,
          categories: allCategories.length,
        };
        setCounts(nextCounts);
        writeHomeCache({
          services: allServices,
          products: featuredProducts,
          homeBanners: nextHomeBanners || [],
          concertBanners: nextConcertBanners || [],
          concertTickets: nextTickets || [],
          counts: nextCounts,
        });
      }
    } catch (err) {
      if (!hasCachedContent) setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load({ showSpinner: !initialCache });
  }, [load, initialCache]);

  const featuredServices = services.filter((service) => service.featured).slice(0, 3);
  const servicesToShow = featuredServices.length > 0 ? featuredServices : services.slice(0, 3);
  const featuredProducts = products.slice(0, 8);

  return (
    <div>
      {/* ------------------------------------------------------------------ */}
      {/* Hero                                                                */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-b from-brand-50 via-background to-background" />
          <div
            className="absolute inset-0 bg-grid opacity-50"
            style={{
              maskImage: 'radial-gradient(ellipse at 50% 0%, black, transparent 72%)',
              WebkitMaskImage: 'radial-gradient(ellipse at 50% 0%, black, transparent 72%)',
            }}
          />
          <div className="animate-aurora absolute -left-24 -top-24 h-80 w-80 rounded-full bg-brand-300/40 blur-3xl" />
          <div className="animate-float-slow absolute -right-20 top-10 h-96 w-96 rounded-full bg-accent/50 blur-3xl" />
          <div className="animate-float absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-brand-200/40 blur-3xl" />
        </div>

        <div className="container relative grid items-center gap-14 py-20 lg:grid-cols-[1.05fr_0.95fr] lg:py-28">
          <div>
            <span className="eyebrow animate-fade-up">
              <Sparkles className="h-4 w-4" />
              Services &amp; e-commerce
            </span>

            <h1 className="animate-fade-up stagger-1 mt-6 text-balance text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              Des services experts et une boutique en ligne{' '}
              <span className="text-gradient">pensés pour vous</span>
            </h1>

            <p className="animate-fade-up stagger-2 mt-6 max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
              Oduc réunit des prestations professionnelles et des produits de qualité au même endroit.
              Commandez en ligne, payez par Mobile Money ou à la livraison.
            </p>

            <div className="animate-fade-up stagger-3 mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="group">
                <Link to="/services">
                  Découvrir nos services
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="group">
                <Link to="/boutique">
                  <Store className="h-4 w-4" />
                  Explorer la boutique
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary" className="group">
                <Link to="/billetterie">
                  <TicketIcon className="h-4 w-4" />
                  Billetterie Concert
                </Link>
              </Button>
            </div>

            <ul className="animate-fade-up stagger-4 mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground">
              {['Livraison rapide', 'Paiement Mobile Money', 'Support 7j/7'].map((item) => (
                <li key={item} className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-primary" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Visuel d'identité */}
          <div className="relative mx-auto w-full max-w-md">
            <div className="animate-float-slow relative rounded-[2rem] border border-primary/15 bg-white/80 p-8 shadow-brand backdrop-blur">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white">
                  <Briefcase className="h-6 w-6" />
                </span>
                <div>
                  <p className="text-lg font-extrabold leading-tight">Identité Oduc</p>
                  <p className="text-xs text-muted-foreground">Turquoise · Menthe · Blanc</p>
                </div>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
                Un univers visuel cohérent, pensé pour inspirer confiance dès le premier regard.
              </p>

              <div className="mt-6 grid grid-cols-3 gap-2.5">
                <Link
                  to="/services"
                  className="group flex flex-col justify-between rounded-xl bg-brand-500 p-3 text-white shadow-sm transition-transform hover:-translate-y-0.5"
                >
                  <Briefcase className="h-4 w-4 text-white/90" />
                  <div className="mt-2">
                    <p className="text-base font-black leading-none">{counts.services || 8}+</p>
                    <p className="mt-1 text-[11px] font-semibold text-white/90">Services</p>
                  </div>
                </Link>
                <Link
                  to="/boutique"
                  className="group flex flex-col justify-between rounded-xl bg-accent p-3 text-brand-900 shadow-sm transition-transform hover:-translate-y-0.5"
                >
                  <Store className="h-4 w-4 text-brand-900" />
                  <div className="mt-2">
                    <p className="text-base font-black leading-none">{counts.products || 10}+</p>
                    <p className="mt-1 text-[11px] font-semibold text-brand-900/90">Produits</p>
                  </div>
                </Link>
                <Link
                  to="/billetterie"
                  className="group flex flex-col justify-between rounded-xl bg-brand-900 p-3 text-white shadow-sm transition-transform hover:-translate-y-0.5"
                >
                  <TicketIcon className="h-4 w-4 text-accent" />
                  <div className="mt-2">
                    <p className="text-base font-black leading-none">{concertTickets.length || 4}</p>
                    <p className="mt-1 text-[11px] font-semibold text-brand-100">Billets</p>
                  </div>
                </Link>
              </div>

              <div className="mt-6 flex items-center gap-2 rounded-xl bg-primary/5 px-4 py-3 text-sm font-semibold text-primary">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                Qualité, confiance et proximité
              </div>
            </div>

            <div className="animate-float absolute -bottom-5 left-6 hidden rounded-2xl border border-border/70 bg-background/95 px-4 py-3 shadow-soft backdrop-blur sm:block">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-500/10 text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold leading-tight">Commande livrée</p>
                  <p className="text-[11px] text-muted-foreground">En 24 à 72h</p>
                </div>
              </div>
            </div>

            <div className="animate-bob absolute -right-3 top-6 hidden rounded-2xl border border-border/70 bg-background/95 px-4 py-3 shadow-soft backdrop-blur sm:block">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-primary" />
                <p className="text-xs font-bold">+{counts.products} produits</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Bandeau de confiance                                                */}
      {/* ------------------------------------------------------------------ */}
      <section className="border-b border-border/60 bg-muted/40 py-6">
        <div className="marquee container">
          <div className="marquee-track gap-12">
            {[...Array(2)].map((_, loop) => (
              <div key={loop} className="flex shrink-0 items-center gap-12">
                {[
                  { icon: Truck, label: 'Livraison rapide' },
                  { icon: ShieldCheck, label: 'Paiement sécurisé' },
                  { icon: CreditCard, label: 'Mobile Money' },
                  { icon: Headphones, label: 'Support 7j/7' },
                  { icon: Package, label: 'Produits sélectionnés' },
                  { icon: Sparkles, label: 'Services sur mesure' },
                ].map(({ icon: Icon, label }) => (
                  <span
                    key={label}
                    className="inline-flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-muted-foreground"
                  >
                    <Icon className="h-4 w-4 text-primary" />
                    {label}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Carrousel général de la page d'accueil (au-dessus des services)     */}
      {/* ------------------------------------------------------------------ */}
      {homeBanners.length > 0 ? (
        <section className="container pt-14">
          <Reveal>
            <BannerCarousel banners={homeBanners} eyebrow="À la une · Oduc" />
          </Reveal>
        </section>
      ) : null}

      {/* ------------------------------------------------------------------ */}
      {/* Services en vedette                                                 */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative overflow-hidden border-y border-border/60 bg-muted/30 py-20 mt-14">
        <div className="pointer-events-none absolute -right-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-accent/30 blur-3xl" />
        <div className="container relative">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading
              align="left"
              eyebrow="Nos services"
              icon={Briefcase}
              title="Des prestations professionnelles sur mesure"
              description="Développement, marketing, assistance et bien plus encore."
            />
            <Reveal delay={120}>
              <Button asChild variant="outline" className="group">
                <Link to="/services">
                  Voir tous les services
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Button>
            </Reveal>
          </div>

          {loading ? (
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-72 rounded-2xl" />
              ))}
            </div>
          ) : servicesError ? (
            <div className="mt-12 flex flex-col items-center gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-10 text-center">
              <p className="text-sm text-destructive">
                Impossible de charger les services pour le moment.
              </p>
              <Button variant="outline" onClick={load}>
                <Loader2 className="mr-2 h-4 w-4" /> Réessayer
              </Button>
            </div>
          ) : servicesToShow.length === 0 ? (
            <div className="mt-12 rounded-2xl border border-border/70 bg-card p-12 text-center shadow-soft">
              <Briefcase className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-3 font-semibold">Nos services arrivent bientôt</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Contactez-nous en attendant pour discuter de votre projet.
              </p>
              <Button asChild variant="outline" className="mt-5">
                <Link to="/contact">Nous contacter</Link>
              </Button>
            </div>
          ) : (
            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {servicesToShow.map((service, index) => (
                <Reveal key={service._id} delay={index * 100}>
                  <ServiceCard service={service} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Billetterie Concert & Bannières (distinctes du carrousel général)   */}
      {/* ------------------------------------------------------------------ */}
      <ConcertSection
        banners={concertBanners}
        tickets={concertTickets}
        loading={loading}
        error={ticketsError}
        onRetry={load}
        onTicketPurchased={(ticketId, remainingQuantity) => {
          setConcertTickets((prev) =>
            prev.map((t) =>
              t._id === ticketId && typeof remainingQuantity === 'number'
                ? { ...t, quantity: remainingQuantity, soldCount: (t.soldCount || 0) + 1 }
                : t
            )
          );
        }}
      />

      {/* ------------------------------------------------------------------ */}
      {/* Avantages                                                           */}
      {/* ------------------------------------------------------------------ */}
      <section className="container py-20">
        <SectionHeading
          eyebrow="Pourquoi Oduc"
          icon={Sparkles}
          title="Une expérience simple, fiable et complète"
          description="Des services pensés pour vous accompagner et une boutique qui vous facilite la vie."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, index) => (
            <Reveal
              key={feature.title}
              delay={index * 90}
              className="card-lift group rounded-2xl border border-border/70 bg-card p-6 shadow-soft hover:border-primary/40"
            >
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary transition-colors duration-300 group-hover:bg-gradient-to-br group-hover:from-brand-500 group-hover:to-brand-700 group-hover:text-white">
                <feature.icon className="h-6 w-6" />
              </span>
              <h3 className="mt-5 text-lg font-bold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Produits en vedette                                                 */}
      {/* ------------------------------------------------------------------ */}
      <section className="container py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            align="left"
            eyebrow="Notre boutique"
            icon={Store}
            title="Des produits sélectionnés avec soin"
            description="Électronique, mode, beauté, maison et bien plus."
          />
          <Reveal delay={120}>
            <Button asChild variant="outline" className="group">
              <Link to="/boutique">
                Voir toute la boutique
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </Button>
          </Reveal>
        </div>

        <div className="mt-12">
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-80 rounded-2xl" />
              ))}
            </div>
          ) : productsError || error ? (
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-10 text-center">
              <p className="text-sm text-destructive">
                Impossible de charger la boutique pour le moment.
              </p>
              <Button variant="outline" onClick={load}>
                <Loader2 className="mr-2 h-4 w-4" /> Réessayer
              </Button>
            </div>
          ) : featuredProducts.length === 0 ? (
            <div className="rounded-2xl border border-border bg-muted/40 p-12 text-center">
              <Package className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-3 font-semibold">Les produits arrivent bientôt</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Revenez très vite découvrir notre sélection.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProducts.map((product, index) => (
                <Reveal key={product._id} delay={index * 70}>
                  <ProductCard product={product} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Statistiques                                                        */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative overflow-hidden bg-brand-900 py-20 text-white">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
        <div className="pointer-events-none absolute -left-20 top-0 h-72 w-72 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 bottom-0 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />

        <div className="container relative">
          <Reveal className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-sm font-semibold">
              <Sparkles className="h-4 w-4" /> Oduc en chiffres
            </span>
            <h2 className="mt-4 text-balance text-3xl font-black tracking-tight sm:text-4xl">
              Une plateforme qui grandit avec vous
            </h2>
          </Reveal>

          <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { value: counts.products, suffix: '+', label: 'Produits en vedette', icon: Package },
              { value: counts.services, suffix: '+', label: 'Services proposés', icon: Briefcase },
              { value: counts.categories, suffix: '', label: 'Catégories', icon: Store },
              { value: 98, suffix: '%', label: 'Clients satisfaits', icon: Star },
            ].map((stat, index) => (
              <Reveal
                key={`${stat.label}-${stat.value}`}
                delay={index * 90}
                className="rounded-2xl border border-white/10 bg-white/5 p-6 text-center backdrop-blur transition-colors duration-300 hover:bg-white/10"
              >
                <stat.icon className="mx-auto h-7 w-7 text-accent" />
                <p className="mt-4 text-4xl font-black">
                  <CountUp value={stat.value} suffix={stat.suffix} />
                </p>
                <p className="mt-1 text-sm text-brand-100/80">{stat.label}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Comment ça marche                                                   */}
      {/* ------------------------------------------------------------------ */}
      <section className="container py-20">
        <SectionHeading
          eyebrow="Comment ça marche"
          icon={CheckCircle2}
          title="Commander n’a jamais été aussi simple"
          description="Trois étapes suffisent pour recevoir vos produits."
        />

        <div className="relative mt-14 grid gap-8 md:grid-cols-3">
          <div className="absolute left-0 right-0 top-7 hidden h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent md:block" />
          {STEPS.map((step, index) => (
            <Reveal key={step.title} delay={index * 120} className="relative text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand">
                <step.icon className="h-6 w-6" />
              </span>
              <p className="mt-4 text-xs font-bold uppercase tracking-widest text-primary">
                Étape {index + 1}
              </p>
              <h3 className="mt-1 text-lg font-bold">{step.title}</h3>
              <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
                {step.text}
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Témoignages                                                         */}
      {/* ------------------------------------------------------------------ */}
      <section className="border-y border-border/60 bg-muted/30 py-20">
        <div className="container">
          <SectionHeading
            eyebrow="Témoignages"
            icon={Quote}
            title="Ils nous font confiance"
            description="Ce que disent nos clients après leur expérience avec Oduc."
          />

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((testimonial, index) => (
              <Reveal
                key={testimonial.name}
                delay={index * 100}
                className="card-lift relative rounded-2xl border border-border/70 bg-card p-6 shadow-soft hover:border-primary/40"
              >
                <Quote className="h-8 w-8 text-primary/25" />
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  “{testimonial.text}”
                </p>
                <div className="mt-6 flex items-center gap-3 border-t border-border pt-4">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold text-white">
                    {testimonial.name[0]}
                  </span>
                  <div>
                    <p className="text-sm font-bold">{testimonial.name}</p>
                    <p className="text-xs text-muted-foreground">{testimonial.role}</p>
                  </div>
                  <span className="ml-auto flex gap-0.5">
                    {[...Array(5)].map((_, star) => (
                      <Star key={star} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </span>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Appel à l'action                                                    */}
      {/* ------------------------------------------------------------------ */}
      <section className="container py-20">
        <Reveal className="gradient-pan relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 via-brand-600 to-brand-700 px-8 py-14 text-center text-white shadow-brand sm:px-16">
          <div className="pointer-events-none absolute inset-0 bg-dots opacity-20" />
          <div className="relative">
            <h2 className="text-balance text-3xl font-black tracking-tight sm:text-4xl">
              Prêt à démarrer votre projet ?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-pretty text-white/90">
              Parlez-nous de vos besoins ou explorez la boutique dès maintenant. Notre équipe vous
              accompagne à chaque étape.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button
                asChild
                size="lg"
                className="group bg-white text-primary hover:bg-white/90 hover:brightness-100"
              >
                <Link to="/contact">
                  Nous contacter
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/40 bg-white/10 text-white hover:border-white hover:bg-white/20 hover:text-white"
              >
                <Link to="/boutique">
                  <Store className="h-4 w-4" />
                  Aller à la boutique
                </Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
