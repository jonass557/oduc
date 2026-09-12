import { Link } from 'react-router-dom';
import {
  Briefcase,
  Store,
  Target,
  Heart,
  ShieldCheck,
  Users,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Rocket,
  Handshake,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import PageHero from '@/components/PageHero';
import Reveal from '@/components/Reveal';
import CountUp from '@/components/CountUp';
import SectionHeading from '@/components/SectionHeading';

const VALUES = [
  { icon: ShieldCheck, title: 'Qualité', text: 'Des services et produits sélectionnés avec soin.' },
  { icon: Target, title: 'Fiabilité', text: 'Des engagements tenus et une livraison soignée.' },
  { icon: Heart, title: 'Proximité', text: 'Une équipe à votre écoute, proche de vos besoins.' },
  { icon: Users, title: 'Service client', text: 'Un accompagnement personnalisé à chaque étape.' },
];

const STATS = [
  { value: 500, suffix: '+', label: 'Commandes traitées' },
  { value: 250, suffix: '+', label: 'Clients accompagnés' },
  { value: 8, suffix: '', label: 'Services proposés' },
  { value: 98, suffix: '%', label: 'Clients satisfaits' },
];

const COMMITMENTS = [
  'Une réponse rapide à chaque demande',
  'Des prix clairs, sans surprise',
  'Un paiement flexible et sécurisé',
  'Une livraison suivie de bout en bout',
];

export default function AboutPage() {
  return (
    <div>
      <PageHero
        eyebrow="À propos"
        icon={Briefcase}
        title="À propos d’Oduc"
        description="Votre partenaire services & boutique, alliant qualité, confiance et proximité."
      />

      <section className="container py-16">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <span className="eyebrow">
              <Sparkles className="h-4 w-4" /> Notre histoire
            </span>
            <h2 className="mt-5 text-balance text-3xl font-black tracking-tight sm:text-4xl">
              Une plateforme pensée pour vous servir
            </h2>
            <p className="mt-5 text-pretty leading-relaxed text-muted-foreground">
              Oduc est une plateforme professionnelle qui réunit une large gamme de services et une
              boutique en ligne. Notre objectif est simple : vous offrir un accès facile à des
              prestations et des produits de qualité, avec un paiement flexible — Mobile Money ou à
              la livraison.
            </p>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              De la commande à la livraison, nous mettons un point d’honneur à respecter nos
              engagements et à vous accompagner avec un service client réactif.
            </p>

            <ul className="mt-7 grid gap-3 sm:grid-cols-2">
              {COMMITMENTS.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="group">
                <Link to="/boutique">
                  <Store className="h-4 w-4" />
                  Découvrir la boutique
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/services">Voir nos services</Link>
              </Button>
            </div>
          </Reveal>

          <Reveal delay={140} className="relative">
            <div className="animate-float-slow rounded-3xl border border-primary/15 bg-gradient-to-br from-brand-100 via-accent/30 to-background p-10 text-center shadow-brand">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white">
                <Briefcase className="h-8 w-8" />
              </span>
              <p className="mt-5 text-2xl font-black tracking-tight">Oduc</p>
              <p className="text-sm text-muted-foreground">
                Services professionnels &amp; e-commerce
              </p>

              <div className="mt-8 grid grid-cols-3 gap-3">
                {[
                  { icon: Rocket, label: 'Réactivité' },
                  { icon: Handshake, label: 'Confiance' },
                  { icon: Heart, label: 'Proximité' },
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl bg-background/70 p-3 backdrop-blur">
                    <item.icon className="mx-auto h-5 w-5 text-primary" />
                    <p className="mt-2 text-xs font-semibold">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="animate-float absolute -bottom-5 -left-5 hidden rounded-2xl border border-border/70 bg-background/95 px-5 py-4 shadow-soft backdrop-blur sm:block">
              <p className="text-xs text-muted-foreground">Satisfaction client</p>
              <p className="text-2xl font-black text-primary">
                <CountUp value={98} suffix="%" />
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="relative overflow-hidden bg-brand-900 py-16 text-white">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.08]" />
        <div className="container relative grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((stat, index) => (
            <Reveal key={stat.label} delay={index * 80} className="text-center">
              <p className="text-4xl font-black">
                <CountUp value={stat.value} suffix={stat.suffix} />
              </p>
              <p className="mt-1 text-sm text-brand-100/80">{stat.label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container py-16">
        <SectionHeading
          eyebrow="Nos valeurs"
          icon={Heart}
          title="Ce qui guide notre travail"
          description="Quatre principes simples, appliqués à chaque projet et chaque commande."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((value, index) => (
            <Reveal
              key={value.title}
              delay={index * 90}
              className="card-lift group rounded-2xl border border-border/70 bg-card p-6 text-center shadow-soft hover:border-primary/40"
            >
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary transition-colors duration-300 group-hover:bg-gradient-to-br group-hover:from-brand-500 group-hover:to-brand-700 group-hover:text-white">
                <value.icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-bold">{value.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{value.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container pb-20">
        <Reveal className="gradient-pan relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 via-brand-600 to-brand-700 px-8 py-14 text-center text-white shadow-brand sm:px-16">
          <div className="pointer-events-none absolute inset-0 bg-dots opacity-20" />
          <div className="relative">
            <h2 className="text-balance text-3xl font-black tracking-tight">
              Travaillons ensemble
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-white/90">
              Un projet de service ou une simple commande : nous sommes là pour vous.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button
                asChild
                size="lg"
                className="bg-white text-primary hover:bg-white/90 hover:brightness-100"
              >
                <Link to="/contact">Nous contacter</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/40 bg-white/10 text-white hover:border-white hover:bg-white/20 hover:text-white"
              >
                <Link to="/services">Nos services</Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
