import { useEffect, useRef, useState } from 'react';

const format = (value, decimals) =>
  new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);

/**
 * Anime un nombre de 0 jusqu'à sa valeur cible lorsque l'élément devient
 * visible. Utilisé pour les statistiques.
 */
export default function CountUp({
  value,
  duration = 1600,
  decimals = 0,
  prefix = '',
  suffix = '',
  className,
}) {
  const target = Number(value) || 0;
  const ref = useRef(null);
  const started = useRef(false);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    if (typeof IntersectionObserver === 'undefined') {
      setCurrent(target);
      return undefined;
    }

    let frame = 0;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting || started.current) return;
          started.current = true;
          const startTime = performance.now();

          const tick = (now) => {
            const progress = Math.min(1, (now - startTime) / duration);
            const eased = 1 - (1 - progress) ** 3;
            setCurrent(target * eased);
            if (progress < 1) frame = requestAnimationFrame(tick);
          };

          frame = requestAnimationFrame(tick);
          observer.disconnect();
        });
      },
      { threshold: 0.3 }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target, duration]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {format(current, decimals)}
      {suffix}
    </span>
  );
}
