import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Case à cocher de la marque Oduc.
 *
 * Le `<input>` est volontairement imbriqué dans le `<label>` (association
 * implicite) afin de rester compatible avec `register()` de react-hook-form,
 * qui transmet sa propre `ref` via les props.
 */
export function Checkbox({ className, label, description, id, ...props }) {
  return (
    <label className={cn('group flex cursor-pointer items-start gap-3', className)}>
      <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
        <input
          id={id}
          type="checkbox"
          className={cn(
            'peer h-5 w-5 cursor-pointer appearance-none rounded-md border border-input bg-background shadow-sm transition-all duration-200',
            'checked:border-primary checked:bg-gradient-to-br checked:from-brand-500 checked:to-brand-600',
            'hover:border-primary/50 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15',
            'disabled:cursor-not-allowed disabled:opacity-50'
          )}
          {...props}
        />
        <Check
          strokeWidth={3}
          className="pointer-events-none absolute h-3.5 w-3.5 scale-50 text-white opacity-0 transition-all duration-200 peer-checked:scale-100 peer-checked:opacity-100"
        />
      </span>

      {label || description ? (
        <span className="min-w-0 select-none">
          {label ? (
            <span className="block text-sm font-medium leading-5 transition-colors group-hover:text-primary">
              {label}
            </span>
          ) : null}
          {description ? (
            <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>
          ) : null}
        </span>
      ) : null}
    </label>
  );
}

export default Checkbox;
