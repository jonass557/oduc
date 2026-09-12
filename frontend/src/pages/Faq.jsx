import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, HelpCircle, MessageCircle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import PageHero from '@/components/PageHero';
import Reveal from '@/components/Reveal';
import { cn } from '@/lib/utils';

const FAQS = [
  {
    q: 'Quels sont les modes de paiement acceptés ?',
    a: 'Nous acceptons le Mobile Money (Orange Money, MTN, Moov…) ainsi que le paiement à la livraison en espèces.',
  },
  {
    q: 'Combien de temps prend la livraison ?',
    a: 'La livraison dépend de votre localisation. En général, elle intervient sous 24 à 72h après confirmation de la commande.',
  },
  {
    q: 'Puis-je commander sans créer de compte ?',
    a: 'Oui, vous pouvez passer commande sans compte. La création de compte permet simplement de suivre vos commandes plus facilement.',
  },
  {
    q: 'Comment obtenir un devis pour un service ?',
    a: 'Utilisez le formulaire de contact ou WhatsApp, et précisez le service souhaité. Nous vous répondons rapidement avec une proposition.',
  },
  {
    q: 'Les produits sont-ils garantis ?',
    a: 'Nous sélectionnons soigneusement nos produits et services afin de garantir qualité et fiabilité.',
  },
  {
    q: 'Que faire en cas de problème avec ma commande ?',
    a: 'Contactez-nous via le formulaire de contact ou WhatsApp. Nous ferons de notre possible pour résoudre rapidement le problème.',
  },
];

const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || '';

export default function FaqPage() {
  const [open, setOpen] = useState(0);

  const whatsappHref = WHATSAPP_NUMBER
    ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Bonjour Oduc, j’ai une question.')}`
    : '/contact';

  return (
    <div>
      <PageHero
        eyebrow="Questions fréquentes"
        icon={HelpCircle}
        title="Vous avez une question ?"
        description="Les réponses aux questions les plus courantes sur nos services et notre boutique."
      />

      <section className="container max-w-3xl py-16">
        <div className="space-y-3">
          {FAQS.map((faq, index) => {
            const isOpen = open === index;
            return (
              <Reveal key={faq.q} delay={index * 60}>
                <div
                  className={cn(
                    'overflow-hidden rounded-2xl border bg-card shadow-soft transition-all duration-300',
                    isOpen ? 'border-primary/40 shadow-brand' : 'border-border/70 hover:border-primary/30'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? -1 : index)}
                    className="flex w-full items-center justify-between gap-4 p-5 text-left font-semibold"
                    aria-expanded={isOpen}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={cn(
                          'grid h-8 w-8 shrink-0 place-items-center rounded-lg text-xs font-bold transition-colors duration-300',
                          isOpen ? 'bg-gradient-to-br from-brand-500 to-brand-700 text-white' : 'bg-primary/10 text-primary'
                        )}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={cn(
                        'h-5 w-5 shrink-0 text-primary transition-transform duration-300',
                        isOpen && 'rotate-180'
                      )}
                    />
                  </button>

                  <div
                    className={cn(
                      'grid transition-all duration-300 ease-out',
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="border-t border-border bg-muted/30 px-5 py-4 text-sm leading-relaxed text-muted-foreground">
                        {faq.a}
                      </p>
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal className="mt-12 rounded-3xl border border-primary/15 bg-gradient-to-br from-brand-50 via-background to-accent/30 p-8 text-center">
          <h2 className="text-xl font-black tracking-tight">Vous ne trouvez pas votre réponse ?</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Notre équipe est disponible pour répondre à toutes vos questions.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button asChild className="group">
              <a href={whatsappHref} target="_blank" rel="noreferrer">
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            </Button>
            <Button asChild variant="outline" className="group">
              <Link to="/contact">
                Formulaire de contact
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </Button>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
