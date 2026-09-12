import { cn } from '@/lib/utils';

/**
 * État vide réutilisable : pictogramme animé, titre, explication et action
 * facultative (création, réinitialisation de filtre…).
 */
export default function EmptyState({ icon: Icon, title, description, action, className }) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/25 px-6 py-14 text-center',
        className
      )}
    >
      {Icon ? (
        <span className="animate-bob grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-100 to-brand-50 text-primary ring-1 ring-primary/10">
          <Icon className="h-6 w-6" />
        </span>
      ) : null}
      <p className="mt-4 font-bold">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-pretty text-sm text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
