import { cn } from '@/lib/utils';

/**
 * Surface de contenu de l'administration : carte arrondie, ombre douce et
 * bordure fine. Peut accueillir une barre d'outils (`toolbar`) séparée par un
 * filet, comme les en-têtes de tableaux.
 */
export default function DataPanel({ toolbar, className, bodyClassName, children, ...props }) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft',
        className
      )}
      {...props}
    >
      {toolbar ? (
        <div className="border-b border-border/70 bg-muted/30 px-4 py-3">{toolbar}</div>
      ) : null}
      <div className={cn(bodyClassName)}>{children}</div>
    </div>
  );
}
