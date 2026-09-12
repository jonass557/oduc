import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/**
 * État d'erreur réutilisable, avec bouton de nouvelle tentative facultatif.
 */
export default function ErrorState({
  title = 'Une erreur est survenue',
  message,
  onRetry,
  className,
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-12 text-center',
        className
      )}
    >
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-destructive/10 text-destructive">
        <AlertTriangle className="h-6 w-6" />
      </span>
      <p className="font-bold text-destructive">{title}</p>
      {message ? (
        <p className="max-w-md text-pretty text-sm text-destructive/80">{message}</p>
      ) : null}
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-2">
          <RefreshCw className="h-3.5 w-3.5" /> Réessayer
        </Button>
      ) : null}
    </div>
  );
}
