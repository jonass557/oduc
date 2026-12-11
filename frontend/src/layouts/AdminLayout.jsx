import { NavLink, Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard,
  Briefcase,
  FolderTree,
  Package,
  ShoppingCart,
  Users,
  LogOut,
  Menu,
  X,
  Store,
  ExternalLink,
  Ticket,
  Megaphone,
  Settings,
  Mail,
  ClipboardList,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

const NAV = [
  { to: '/admin', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/admin/tickets', label: 'Billets Concert', icon: Ticket },
  { to: '/admin/ticket-orders', label: 'Ordres Billets', icon: ClipboardList },
  { to: '/admin/banners', label: 'Bannières & Carrousels', icon: Megaphone },
  { to: '/admin/services', label: 'Gestion Services', icon: Briefcase },
  { to: '/admin/categories', label: 'Catégories', icon: FolderTree },
  { to: '/admin/products', label: 'Gestion Produits', icon: Package },
  { to: '/admin/orders', label: 'Ordres Produits', icon: ShoppingCart },
  { to: '/admin/messages', label: 'Messages Contact', icon: Mail },
  { to: '/admin/users', label: 'Utilisateurs', icon: Users },
  { to: '/admin/settings', label: 'Paramètres', icon: Settings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const sidebar = (
    <div className="relative flex h-full flex-col overflow-hidden bg-brand-900 text-white">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.07]" />
      <div className="pointer-events-none absolute -left-16 top-0 h-56 w-56 rounded-full bg-brand-500/20 blur-3xl" />

      <div className="relative flex items-center gap-3 border-b border-white/10 p-5">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand">
          <Store className="h-5 w-5" />
        </span>
        <div>
          <p className="font-extrabold leading-tight">Oduc Admin</p>
          <p className="text-xs text-brand-100/70">Espace administrateur</p>
        </div>
      </div>

      <nav className="relative flex-1 space-y-1 overflow-y-auto p-4">
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-300',
                isActive
                  ? 'bg-gradient-to-r from-brand-500 to-brand-600 text-white shadow-brand'
                  : 'text-brand-100/80 hover:translate-x-1 hover:bg-white/10 hover:text-white'
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={cn(
                    'h-4 w-4 transition-transform duration-300',
                    !isActive && 'group-hover:scale-110'
                  )}
                />
                {item.label}
                {isActive && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white/90" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="relative border-t border-white/10 p-4">
        <div className="mb-3 flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold uppercase">
            {user?.firstName?.[0] || 'A'}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="truncate text-xs text-brand-100/70">{user?.email}</p>
          </div>
        </div>
        <Button
          variant="outline"
          className="w-full border-white/20 bg-white/5 text-white hover:border-white/40 hover:bg-white/10 hover:text-white"
          onClick={handleLogout}
        >
          <LogOut className="mr-2 h-4 w-4" /> Se déconnecter
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-muted/40">
      <aside className="hidden w-64 shrink-0 lg:block">{sidebar}</aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border px-4 shadow-[0_10px_30px_-26px_rgba(13,47,44,0.5)] sm:px-6">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)}>
              <Menu className="h-5 w-5" />
            </Button>
            <Link
              to="/"
              className="group inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-primary"
            >
              <ExternalLink className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              Voir le site public
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {user?.firstName} {user?.lastName}
            </span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-xs font-bold uppercase text-white">
              {user?.firstName?.[0] || 'A'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="animate-fade-in absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />
          <div className="animate-slide-left absolute inset-y-0 left-0 w-64">
            <button
              onClick={() => setOpen(false)}
              className="absolute right-3 top-3 z-10 rounded-lg p-1.5 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Fermer le menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </div>
        </div>
      )}
    </div>
  );
}
