import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2, ArrowRight, ArrowLeft, Store, Ticket as TicketIcon, Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Reveal from '@/components/Reveal';
import { formatPrice, isTicketLikeItem } from '@/lib/utils';
import { assetUrl } from '@/lib/assetUrl';

export default function CartPage() {
  const { items, count, subtotal, hasTickets, updateQuantity, removeItem, clearCart } = useCart();
  const containsTickets = hasTickets || items.some(isTicketLikeItem);
  const onlyTickets = items.length > 0 && items.every(isTicketLikeItem);
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="container py-24">
        <Reveal className="mx-auto max-w-md rounded-3xl border border-border/70 bg-card p-12 text-center shadow-soft">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 text-primary">
            <ShoppingCart className="h-8 w-8" />
          </span>
          <h1 className="mt-6 text-2xl font-black">Votre panier est vide</h1>
          <p className="mt-2 text-muted-foreground">
            Découvrez nos produits et remplissez votre panier en quelques clics.
          </p>
          <Button asChild size="lg" className="mt-7 group">
            <Link to="/boutique">
              <Store className="h-4 w-4" />
              Voir la boutique
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </Button>
        </Reveal>
      </div>
    );
  }

  return (
    <div className="container py-12">
      <Button asChild variant="ghost" size="sm" className="-ml-3 mb-6 text-muted-foreground">
        <Link to="/boutique">
          <ArrowLeft className="mr-2 h-4 w-4" /> Continuer mes achats
        </Link>
      </Button>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Mon panier</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {count} article{count > 1 ? 's' : ''} dans votre panier
          </p>
        </div>
        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" onClick={clearCart}>
          <Trash2 className="mr-2 h-4 w-4" /> Vider le panier
        </Button>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {items.map((item, index) => {
            const isTicket = isTicketLikeItem(item);
            const detailPath = item.type === 'ticket'
              ? `/billetterie/${item.slug || item.ticket}`
              : `/boutique/${item.slug}`;
            return (
              <Reveal
                key={item.key || item.product || item.ticket}
                delay={index * 60}
                className="card-lift flex gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-soft hover:border-primary/40"
              >
                <Link to={detailPath} className="shrink-0">
                  <div className="grid h-24 w-24 overflow-hidden rounded-xl bg-muted">
                    {item.image ? (
                      <img src={assetUrl(item.image)} alt={item.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid place-items-center">
                        {isTicket ? (
                          <TicketIcon className="h-7 w-7 text-primary" />
                        ) : (
                          <Store className="h-7 w-7 text-primary" />
                        )}
                      </div>
                    )}
                  </div>
                </Link>

                <div className="flex flex-1 flex-col justify-between">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {isTicket ? (
                          <Badge variant="mint" className="text-[10px]">
                            Billet Concert {item.tier ? `· ${item.tier}` : ''}
                          </Badge>
                        ) : null}
                      </div>
                      <Link
                        to={detailPath}
                        className="font-bold transition-colors hover:text-primary"
                      >
                        {item.name}
                      </Link>
                      {isTicket && item.concertTitle ? (
                        <p className="text-xs text-muted-foreground">{item.concertTitle}</p>
                      ) : null}
                      <p className="mt-1 text-sm font-semibold text-primary">{formatPrice(item.price)}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => removeItem(item.key || item.product)}
                      aria-label="Retirer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <div className="flex items-center rounded-lg border border-border">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-r-none"
                        onClick={() => updateQuantity(item.key || item.product, item.quantity - 1)}
                        aria-label="Diminuer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </Button>
                      <span className="w-9 text-center text-sm font-bold">{item.quantity}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-l-none"
                        onClick={() => updateQuantity(item.key || item.product, item.quantity + 1)}
                        aria-label="Augmenter"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <span className="ml-auto font-extrabold text-primary">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </Reveal>
            );
          })}

          {containsTickets ? (
            <div className="rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs text-primary">
              Information billetterie : les billets de concert inclus dans votre panier se règlent uniquement par paiement Mobile Money en ligne (pas de paiement à la livraison) et sont téléchargeables immédiatement en PDF après paiement.
            </div>
          ) : null}
        </div>

        <div className="lg:col-span-1">
          <Reveal
            delay={120}
            className="sticky top-24 rounded-2xl border border-border/70 bg-card p-6 shadow-soft"
          >
            <h2 className="text-lg font-bold">Récapitulatif</h2>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Articles ({count})</span>
                <span className="font-semibold">{formatPrice(subtotal)}</span>
              </div>
              {!onlyTickets ? (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Livraison</span>
                  <span className="font-semibold">Calculée à l’étape suivante</span>
                </div>
              ) : null}
              <div className="my-2 border-t border-border" />
              <div className="flex items-center justify-between text-base">
                <span className="font-bold">Total estimé</span>
                <span className="text-xl font-black text-primary">{formatPrice(subtotal)}</span>
              </div>
            </div>

            <Button size="lg" className="mt-6 w-full group" onClick={() => navigate('/checkout')}>
              {containsTickets ? 'Procéder au paiement' : 'Passer la commande'}
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Button>

            <ul className="mt-6 space-y-2.5 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <Truck className="h-3.5 w-3.5 text-primary" /> Livraison à Abidjan et alentours
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Paiement Mobile Money ou à la livraison
              </li>
            </ul>

            {!isAuthenticated && (
              <p className="mt-4 text-center text-xs text-muted-foreground">
                Vous pouvez commander sans compte. La connexion est facultative.
              </p>
            )}
          </Reveal>
        </div>
      </div>
    </div>
  );
}
