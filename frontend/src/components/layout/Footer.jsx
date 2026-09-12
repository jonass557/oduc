import { Link } from 'react-router-dom';
import {
  Briefcase,
  MessageCircle,
  Mail,
  MapPin,
  Clock,
  ArrowRight,
  ShieldCheck,
  Truck,
  Store,
} from 'lucide-react';

const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || '';

const NAV_LINKS = [
  { label: 'Accueil', to: '/' },
  { label: 'Services', to: '/services' },
  { label: 'Boutique', to: '/boutique' },
  { label: 'À propos', to: '/a-propos' },
  { label: 'FAQ', to: '/faq' },
  { label: 'Contact', to: '/contact' },
];

const SERVICE_LINKS = [
  'Conception de sites web',
  'Marketing digital',
  'Création de logo & identité visuelle',
  'Assistance informatique',
];

export default function Footer() {
  const whatsappHref = WHATSAPP_NUMBER
    ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Bonjour Oduc, j’aimerais un renseignement.')}`
    : '/contact';

  return (
    <footer className="relative mt-20 overflow-hidden bg-brand-900 text-white">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.06]" />
      <div className="pointer-events-none absolute -left-24 top-0 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />

      <div className="container relative grid gap-10 py-16 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Link to="/" className="group flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand transition-transform duration-300 group-hover:scale-105">
              <Briefcase className="h-5 w-5" />
            </span>
            <span className="text-xl font-black tracking-tight">Oduc</span>
          </Link>
          <p className="max-w-xs text-sm leading-relaxed text-brand-100/80">
            Services professionnels et boutique en ligne. Qualité, confiance et proximité, à chaque
            commande comme à chaque projet.
          </p>
          <div className="flex gap-2.5">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
              className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-white transition-all duration-300 hover:-translate-y-1 hover:bg-brand-500"
            >
              <MessageCircle className="h-4 w-4" />
            </a>
            <a
              href="mailto:contact@oduc.com"
              aria-label="Email"
              className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-white transition-all duration-300 hover:-translate-y-1 hover:bg-brand-500"
            >
              <Mail className="h-4 w-4" />
            </a>
            <Link
              to="/boutique"
              aria-label="Boutique"
              className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-white transition-all duration-300 hover:-translate-y-1 hover:bg-brand-500"
            >
              <Store className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white/90">Navigation</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="group inline-flex items-center text-brand-100/80 transition-colors hover:text-accent"
                >
                  <span className="mr-0 h-px w-0 bg-accent transition-all duration-300 group-hover:mr-2 group-hover:w-4" />
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white/90">Nos services</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {SERVICE_LINKS.map((label) => (
              <li key={label}>
                <Link
                  to="/services"
                  className="group inline-flex items-center text-brand-100/80 transition-colors hover:text-accent"
                >
                  <span className="mr-0 h-px w-0 bg-accent transition-all duration-300 group-hover:mr-2 group-hover:w-4" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-white/90">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-brand-100/80">
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <a href="mailto:contact@oduc.com" className="transition-colors hover:text-accent">
                contact@oduc.com
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              Abidjan, Côte d’Ivoire
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              Lun – Sam : 8h – 18h
            </li>
          </ul>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-500"
          >
            <MessageCircle className="h-4 w-4" />
            Discuter sur WhatsApp
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>

      <div className="relative border-t border-white/10">
        <div className="container flex flex-col items-center justify-between gap-4 py-6 text-xs text-brand-100/70 sm:flex-row">
          <span>© {new Date().getFullYear()} Oduc. Tous droits réservés.</span>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 text-accent" /> Livraison disponible
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-accent" /> Paiement sécurisé
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Store className="h-3.5 w-3.5 text-accent" /> Commerce en ligne
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
