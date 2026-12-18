import { createContext, useContext, useCallback, useMemo, useState } from 'react';
import { useToast } from '@/components/ui/toast';

const CartContext = createContext(null);
const CART_KEY = 'oduc_cart';

function normalizeItem(item) {
  if (!item) return null;
  const type = item.type === 'ticket' ? 'ticket' : 'product';
  const refId = type === 'ticket' ? item.ticket || item.product || item.id : item.product || item.id;
  if (!refId) return null;
  const key = item.key || `${type}:${refId}`;
  return {
    key,
    type,
    product: type === 'product' ? refId : undefined,
    ticket: type === 'ticket' ? refId : undefined,
    slug: item.slug || refId,
    name: item.name || '',
    price: Number(item.price || 0),
    image: item.image || '',
    quantity: Math.max(1, Number(item.quantity || 1)),
    concertTitle: item.concertTitle || '',
    tier: item.tier || '',
    eventDate: item.eventDate || '',
    venue: item.venue || '',
  };
}

function readCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_KEY)) || [];
    return Array.isArray(raw) ? raw.map(normalizeItem).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);
  const toast = useToast();

  const persist = useCallback((next) => {
    localStorage.setItem(CART_KEY, JSON.stringify(next));
    setItems(next);
  }, []);

  const addItem = useCallback(
    (product, quantity = 1) => {
      const key = `product:${product._id}`;
      setItems((prev) => {
        const existing = prev.find((i) => i.key === key || i.product === product._id);
        let next;
        if (existing) {
          next = prev.map((i) =>
            i.key === existing.key ? { ...i, quantity: i.quantity + quantity } : i
          );
        } else {
          next = [
            ...prev,
            {
              key,
              type: 'product',
              product: product._id,
              slug: product.slug,
              name: product.name,
              price: product.price,
              image: product.image || '',
              quantity,
            },
          ];
        }
        localStorage.setItem(CART_KEY, JSON.stringify(next));
        return next;
      });
      toast.success('Ajouté au panier', `${product.name} × ${quantity}`);
    },
    [toast]
  );

  const addTicket = useCallback(
    (ticket, quantity = 1) => {
      const key = `ticket:${ticket._id}`;
      setItems((prev) => {
        const existing = prev.find((i) => i.key === key);
        const maxQty = Math.max(1, Number(ticket.quantity || 20));
        let next;
        if (existing) {
          next = prev.map((i) =>
            i.key === key
              ? { ...i, quantity: Math.min(maxQty, i.quantity + quantity) }
              : i
          );
        } else {
          next = [
            ...prev,
            {
              key,
              type: 'ticket',
              ticket: ticket._id,
              slug: ticket.slug || ticket._id,
              name: ticket.title,
              price: ticket.price,
              image: ticket.image || '',
              quantity: Math.min(maxQty, quantity),
              concertTitle: ticket.concertTitle || '',
              tier: ticket.tier || 'Standard',
              eventDate: ticket.eventDate || '',
              venue: ticket.venue || '',
            },
          ];
        }
        localStorage.setItem(CART_KEY, JSON.stringify(next));
        return next;
      });
      toast.success('Billet ajouté au panier', `${ticket.title} × ${quantity}`);
    },
    [toast]
  );

  const removeItem = useCallback((keyOrId) => {
    setItems((prev) => {
      const next = prev.filter(
        (i) => i.key !== keyOrId && i.product !== keyOrId && i.ticket !== keyOrId
      );
      localStorage.setItem(CART_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const updateQuantity = useCallback(
    (keyOrId, quantity) => {
      if (quantity <= 0) return removeItem(keyOrId);
      setItems((prev) => {
        const next = prev.map((i) =>
          i.key === keyOrId || i.product === keyOrId || i.ticket === keyOrId
            ? { ...i, quantity }
            : i
        );
        localStorage.setItem(CART_KEY, JSON.stringify(next));
        return next;
      });
    },
    [removeItem]
  );

  const clearCart = useCallback(() => {
    localStorage.removeItem(CART_KEY);
    setItems([]);
  }, []);

  const { count, subtotal, productItems, ticketItems, hasProducts, hasTickets } = useMemo(() => {
    const prod = items.filter((i) => i.type !== 'ticket');
    const tick = items.filter((i) => i.type === 'ticket');
    return {
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
      productItems: prod,
      ticketItems: tick,
      hasProducts: prod.length > 0,
      hasTickets: tick.length > 0,
    };
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      productItems,
      ticketItems,
      hasProducts,
      hasTickets,
      count,
      subtotal,
      addItem,
      addTicket,
      removeItem,
      updateQuantity,
      clearCart,
      persist,
    }),
    [
      items,
      productItems,
      ticketItems,
      hasProducts,
      hasTickets,
      count,
      subtotal,
      addItem,
      addTicket,
      removeItem,
      updateQuantity,
      clearCart,
      persist,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart doit être utilisé dans <CartProvider>');
  return ctx;
}
