import { cn } from '@/lib/utils';

/**
 * En-tête de page de l'espace d'administration.
 *
 * Version compacte de `PageHero` : elle s'intègre sous la barre supérieure
 * collante de `AdminLayout` (fond dégradé, trame masquée, halo animé) sans
 * voler trop de hauteur utile.
 */
export default function AdminPageHeader({
  icon: Icon,
  title,
  description,
  actions,
  className,
}) {
  return (
    <section
      className={cn(
        'relative overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft',
        className
      )}
    >
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-r from-brand-50 via-background to-background" />
        <div
          className="absolute inset-0 bg-grid opacity-40"
          style={{
            maskImage: 'radial-gradient(ellipse at 0% 0%, black, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(ellipse at 0% 0%, black, transparent 72%)',
          }}
        />
        <div className="animate-aurora absolute -right-12 -top-20 h-48 w-48 rounded-full bg-brand-300/35 blur-3xl" />
        <div className="animate-float-slow absolute -bottom-24 left-1/3 h-40 w-40 rounded-full bg-accent/30 blur-3xl" />
      </div>

      <div className="relative flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          {Icon ? (
            <span className="animate-scale-in grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand">
              <Icon className="h-6 w-6" />
            </span>
          ) : null}
          <div className="min-w-0">
            <h1 className="animate-fade-up text-xl font-black tracking-tight sm:text-2xl">
              {title}
            </h1>
            {description ? (
              <p className="animate-fade-up stagger-1 mt-1 text-sm text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
        </div>

        {actions ? (
          <div className="animate-fade-up stagger-2 flex flex-wrap items-center gap-2">
            {actions}
          </div>
        ) : null}
      </div>
    </section>
  );
}
