import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  MessageCircle,
  MapPin,
  Mail,
  Clock,
  Send,
  Loader2,
  Headphones,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { useSiteSettings } from '@/contexts/SiteSettingsContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import PageHero from '@/components/PageHero';
import Reveal from '@/components/Reveal';
import api from '@/lib/api';

const contactSchema = z.object({
  name: z.string().min(2, 'Votre nom est requis'),
  email: z.string().email('Email invalide'),
  phone: z.string().optional(),
  subject: z.string().min(3, 'Le sujet est requis'),
  message: z.string().min(10, 'Le message doit faire au moins 10 caractères'),
});

export default function ContactPage() {
  const toast = useToast();
  const { site } = useSiteSettings();
  const [sending, setSending] = useState(false);
  const [sentDelivery, setSentDelivery] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(contactSchema) });

  const whatsappNumber = site.whatsappNumber || '';
  const contactEmail = site.contactEmail || 'contact@oduc.com';
  const address = site.address || 'Abidjan, Côte d’Ivoire';
  const hours = site.hours || 'Lun – Sam : 8h – 18h';
  const destination = site.contactDestination || 'email';

  const onSubmit = async (data) => {
    setSending(true);
    try {
      const res = await api.post('/contact', data);
      const delivery = res.data?.data?.delivery || {};
      setSentDelivery(delivery);

      if (
        (delivery.destination === 'whatsapp' || delivery.destination === 'both') &&
        delivery.whatsappUrl
      ) {
        window.open(delivery.whatsappUrl, '_blank', 'noopener,noreferrer');
        toast.success(
          'Message transmis vers WhatsApp !',
          'Votre message a été enregistré et préparé pour WhatsApp.'
        );
      } else {
        toast.success('Message envoyé !', `Merci ${data.name}, nous vous répondrons rapidement.`);
      }
      reset();
    } catch (err) {
      toast.error('Envoi impossible', err.message);
    } finally {
      setSending(false);
    }
  };

  const whatsappHref = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        'Bonjour Oduc, j’aimerais un renseignement.'
      )}`
    : '/contact';

  const infos = [
    {
      icon: Mail,
      title: 'Email',
      value: contactEmail,
      href: `mailto:${contactEmail}`,
    },
    { icon: MapPin, title: 'Adresse', value: address },
    { icon: Clock, title: 'Horaires', value: hours },
  ];

  return (
    <div>
      <PageHero
        eyebrow="Contact"
        icon={Headphones}
        title="Contactez-nous"
        description="Une question, un devis, une commande ? Notre équipe vous répond rapidement."
      />

      <section className="container grid gap-8 py-16 lg:grid-cols-3">
        <div className="space-y-5">
          <Reveal className="card-lift rounded-2xl border border-primary/20 bg-gradient-to-br from-brand-50 to-accent/20 p-6 shadow-soft">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white">
              <MessageCircle className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-lg font-bold">WhatsApp</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {whatsappNumber ? `+${whatsappNumber}` : 'La façon la plus rapide d’obtenir une réponse.'}
            </p>
            <Button asChild className="mt-5 w-full group">
              <a
                href={whatsappHref}
                target={whatsappNumber ? '_blank' : undefined}
                rel={whatsappNumber ? 'noreferrer' : undefined}
              >
                <MessageCircle className="h-4 w-4" />
                Ouvrir WhatsApp
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </a>
            </Button>
          </Reveal>

          {infos.map((info, index) => (
            <Reveal
              key={info.title}
              delay={(index + 1) * 80}
              className="card-lift rounded-2xl border border-border/70 bg-card p-6 shadow-soft hover:border-primary/40"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                <info.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-bold">{info.title}</h3>
              {info.href ? (
                <a
                  href={info.href}
                  className="mt-1 block text-sm text-muted-foreground transition-colors hover:text-primary"
                >
                  {info.value}
                </a>
              ) : (
                <p className="mt-1 text-sm text-muted-foreground">{info.value}</p>
              )}
            </Reveal>
          ))}
        </div>

        <Reveal
          delay={120}
          className="rounded-2xl border border-border/70 bg-card p-8 shadow-soft lg:col-span-2"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">Envoyez-nous un message</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {destination === 'whatsapp'
                  ? 'Le message sera directement envoyé vers notre WhatsApp officiel.'
                  : destination === 'both'
                    ? 'Le message sera enregistré pour notre boîte email et ouvert sur WhatsApp.'
                    : 'Remplissez le formulaire ci-dessous : nous revenons vers vous par email rapidement.'}
              </p>
            </div>
          </div>

          {sentDelivery ? (
            <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div className="flex-1 space-y-3">
                  <div>
                    <p className="font-bold text-foreground">Message enregistré avec succès !</p>
                    <p className="text-xs text-muted-foreground">
                      {sentDelivery.destination === 'whatsapp'
                        ? 'Cliquez ci-dessous si la fenêtre WhatsApp ne s’est pas ouverte automatiquement.'
                        : sentDelivery.destination === 'both'
                          ? 'Vous pouvez aussi confirmer l’envoi sur WhatsApp ou via votre messagerie.'
                          : `Votre message a bien été transmis vers ${sentDelivery.contactEmail || contactEmail}.`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {sentDelivery.whatsappUrl &&
                    (sentDelivery.destination === 'whatsapp' || sentDelivery.destination === 'both') ? (
                      <Button asChild size="sm">
                        <a href={sentDelivery.whatsappUrl} target="_blank" rel="noreferrer">
                          <MessageCircle className="h-4 w-4" /> Envoyer sur WhatsApp
                        </a>
                      </Button>
                    ) : null}
                    {sentDelivery.mailtoUrl &&
                    (sentDelivery.destination === 'email' || sentDelivery.destination === 'both') ? (
                      <Button asChild size="sm" variant="outline">
                        <a href={sentDelivery.mailtoUrl}>
                          <Mail className="h-4 w-4" /> Ouvrir dans mon application email
                        </a>
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-7 grid gap-5 sm:grid-cols-2">
            <div>
              <Label>Nom complet *</Label>
              <Input className="mt-1.5" placeholder="Votre nom" {...register('name')} />
              {errors.name && <p className="mt-1 text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div>
              <Label>Email *</Label>
              <Input className="mt-1.5" type="email" placeholder="vous@email.com" {...register('email')} />
              {errors.email && (
                <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>
              )}
            </div>
            <div>
              <Label>Téléphone (optionnel)</Label>
              <Input className="mt-1.5" placeholder="07 00 00 00 00" {...register('phone')} />
            </div>
            <div>
              <Label>Sujet *</Label>
              <Input className="mt-1.5" placeholder="Demande de devis…" {...register('subject')} />
              {errors.subject && (
                <p className="mt-1 text-xs text-destructive">{errors.subject.message}</p>
              )}
            </div>
            <div className="sm:col-span-2">
              <Label>Message *</Label>
              <Textarea
                className="mt-1.5"
                rows={6}
                placeholder="Décrivez votre besoin…"
                {...register('message')}
              />
              {errors.message && (
                <p className="mt-1 text-xs text-destructive">{errors.message.message}</p>
              )}
            </div>
            <div className="sm:col-span-2">
              <Button size="lg" type="submit" disabled={sending} className="w-full sm:w-auto">
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    {destination === 'whatsapp' ? (
                      <MessageCircle className="h-4 w-4" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    {destination === 'whatsapp' ? 'Envoyer via WhatsApp' : 'Envoyer le message'}
                  </>
                )}
              </Button>
            </div>
          </form>

          <div className="mt-8 rounded-2xl border border-border/70 bg-muted/40 p-5 text-sm text-muted-foreground">
            Vous cherchez une réponse immédiate ? Consultez notre{' '}
            <Link to="/faq" className="font-semibold text-primary hover:underline">
              FAQ
            </Link>{' '}
            — les questions les plus fréquentes y sont traitées.
          </div>
        </Reveal>
      </section>
    </div>
  );
}
