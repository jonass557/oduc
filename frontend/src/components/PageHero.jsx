/**
 * En-tête de page interne : fond animé + titre + description + zone libre.
 */
export default function PageHero({ eyebrow, icon: Icon, title, description, children }) {
  return (
    <section className="relative overflow-hidden border-b border-border/60">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-b from-brand-50 via-background to-background" />
        <div
          className="absolute inset-0 bg-grid opacity-45"
          style={{
            maskImage: 'radial-gradient(ellipse at 50% 0%, black, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(ellipse at 50% 0%, black, transparent 75%)',
          }}
        />
        <div className="animate-aurora absolute -left-24 -top-28 h-72 w-72 rounded-full bg-brand-300/40 blur-3xl" />
        <div className="animate-float-slow absolute -right-20 top-0 h-80 w-80 rounded-full bg-accent/40 blur-3xl" />
      </div>

      <div className="container relative py-16 text-center sm:py-20">
        {eyebrow ? (
          <span className="eyebrow animate-fade-up">
            {Icon ? <Icon className="h-4 w-4" /> : null}
            {eyebrow}
          </span>
        ) : null}

        <h1 className="animate-fade-up stagger-1 mt-5 text-balance text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
          {title}
        </h1>

        {description ? (
          <p className="animate-fade-up stagger-2 mx-auto mt-4 max-w-2xl text-pretty text-muted-foreground">
            {description}
          </p>
        ) : null}

        {children ? <div className="animate-fade-up stagger-3 mt-8">{children}</div> : null}
      </div>
    </section>
  );
}
