import { cn } from '@/lib/utils';

/**
 * Bloc de formulaire : titre, description facultative et contenu, dans une
 * carte arrondie cohérente avec le reste de l'espace d'administration.
 */
export default function FormSection({ icon: Icon, title, description, className, children }) {
  return (
    <section
      className={cn('rounded-2xl border border-border/70 bg-card p-6 shadow-soft', className)}
    >
      <header className="flex items-start gap-3">
        {Icon ? (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-brand">
            <Icon className="h-4 w-4" />
          </span>
        ) : null}
        <div className="min-w-0">
          <h2 className="font-bold leading-tight">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
          ) : null}
        </div>
      </header>

      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}
