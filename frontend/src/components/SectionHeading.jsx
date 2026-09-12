import { cn } from '@/lib/utils';
import Reveal from '@/components/Reveal';

/**
 * En-tête de section homogène (badge + titre + sous-titre).
 */
export default function SectionHeading({
  eyebrow,
  icon: Icon,
  title,
  description,
  align = 'center',
  className,
}) {
  const centered = align === 'center';

  return (
    <Reveal
      className={cn(
        'max-w-2xl',
        centered ? 'mx-auto text-center' : 'text-left',
        className
      )}
    >
      {eyebrow ? (
        <span className="eyebrow">
          {Icon ? <Icon className="h-4 w-4" /> : null}
          {eyebrow}
        </span>
      ) : null}
      <h2 className="mt-4 text-balance text-3xl font-black tracking-tight sm:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className={cn('mt-3 text-pretty text-muted-foreground', centered && 'mx-auto')}>
          {description}
        </p>
      ) : null}
    </Reveal>
  );
}
