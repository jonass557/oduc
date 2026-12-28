import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ShoppingCart, User, Menu, X, Briefcase, ArrowRight } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { assetUrl } from '@/lib/assetUrl';
import { cn } from '@/lib/utils';
import ScrollProgress from '@/components/ScrollProgress';

const NAV_LINKS = [
  { label: 'Accueil', to: '/' },
  { label: 'Services', to: '/services' },
  { label: 'Boutique', to: '/boutique' },
  { label: 'Billetterie', to: '/billetterie' },
  { label: 'Mes ordres', to: '/mes-ordres' },
  { label: 'À propos', to: '/a-propos' },
  { label: 'Contact', to: '/contact' },
];

export default function Header() {
  const { count } = useCart();
  const { user } = useAuth();
  const { site } = useSiteSettings();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const isActive = (to) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full transition-all duration-300',
        scrolled
          ? 'glass border-b border-border/60 shadow-[0_14px_34px_-26px_rgba(13,47,44,0.55)]'
          : 'border-b border-transparent bg-background/70 backdrop-blur-sm'
      )}
    >
      <div className="container flex h-16 items-center justify-between gap-4 lg:h-18">
        <Link to="/" className="group flex items-center gap-2.5">
          {site.logoUrl ? (
            <img
              src={assetUrl(site.logoUrl)}
              alt="Oduc"
              className="h-10 w-auto max-w-[140px] rounded-lg object-contain transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <>
              <span className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand transition-transform duration-300 group-hover:scale-105">
                <Briefcase className="h-5 w-5" />
                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              </span>
              <span className="text-gradient text-xl font-black tracking-tight">Oduc</span>
            </>
          )}
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  'group relative rounded-lg px-3 py-2 text-sm font-semibold transition-colors duration-200',
                  active ? 'text-primary' : 'text-foreground/70 hover:text-primary'
                )}
              >
                {link.label}
                <span
                  className={cn(
                    'absolute inset-x-3 bottom-0.5 h-0.5 origin-left rounded-full bg-gradient-to-r from-brand-500 to-accent transition-transform duration-300',
                    active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                  )}
                />
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Button
            asChild
            variant="outline"
            className="relative hidden h-10 sm:inline-flex"
          >
            <Link to="/panier" aria-label="Panier">
              <ShoppingCart className="mr-2 h-4 w-4" />
              Panier
              {count > 0 && (
                <span
                  key={count}
                  className="animate-scale-in absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 px-1 text-xs font-bold text-primary-foreground shadow-sm"
                >
                  {count}
                </span>
              )}
            </Link>
          </Button>

          {user ? (
            <Button asChild variant="ghost" className="hidden sm:inline-flex">
              <Link to={user.role === 'admin' ? '/admin' : '/dashboard'}>
                <User className="mr-2 h-4 w-4" />
                {user.role === 'admin' ? 'Admin' : `Mon dashboard (${user.firstName})`}
              </Link>
            </Button>
          ) : (
            <Button asChild className="hidden sm:inline-flex">
              <Link to="/connexion">
                <User className="mr-2 h-4 w-4" />
                Se connecter
              </Link>
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setOpen((value) => !value)}
            aria-label="Ouvrir le menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {open && (
        <div className="animate-fade-down border-t border-border/60 bg-background md:hidden">
          <div className="container flex flex-col gap-1 py-4">
            {NAV_LINKS.map((link, index) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                style={{ animationDelay: `${index * 40}ms` }}
                className={cn(
                  'animate-fade-up rounded-xl px-4 py-3 text-sm font-semibold transition-colors',
                  isActive(link.to)
                    ? 'bg-primary/10 text-primary'
                    : 'text-foreground/80 hover:bg-primary/5 hover:text-primary'
                )}
              >
                {link.label}
              </Link>
            ))}

            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button asChild variant="outline">
                <Link to="/panier">
                  <ShoppingCart className="mr-2 h-4 w-4" />
                  Panier ({count})
                </Link>
              </Button>
              <Button asChild>
                <Link to={user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/connexion'}>
                  {user ? (user.role === 'admin' ? 'Admin' : 'Dashboard') : 'Se connecter'}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      <ScrollProgress />
    </header>
  );
}
