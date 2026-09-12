import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Sélecteur natif stylé, aligné sur le champ `Input` (h-11, rounded-xl,
 * anneau de focus aux couleurs de la marque).
 */
export function Select({ className, wrapperClassName, children, ...props }) {
  return (
    <div className={cn('relative', wrapperClassName)}>
      <select
        className={cn(
          'peer h-11 w-full cursor-pointer appearance-none rounded-xl border border-input bg-background px-3.5 pr-10 text-sm shadow-sm transition-all duration-200',
          'hover:border-primary/40 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15',
          'disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors peer-focus:text-primary" />
    </div>
  );
}

export default Select;
