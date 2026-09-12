import { createContext, useContext, useCallback, useMemo, useState } from 'react';
import { useToast } from '@/components/ui/toast';

const CartContext = createContext(null);
const CART_KEY = 'oduc_cart';

function readCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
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
      setItems((prev) => {
        const existing = prev.find((i) => i.product === product._id);
        let next;
        if (existing) {
          next = prev.map((i) =>
            i.product === product._id ? { ...i, quantity: i.quantity + quantity } : i
          );
        } else {
          next = [
            ...prev,
            {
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

  const removeItem = useCallback(
    (productId) => {
      setItems((prev) => {
        const next = prev.filter((i) => i.product !== productId);
        localStorage.setItem(CART_KEY, JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const updateQuantity = useCallback(
    (productId, quantity) => {
      if (quantity <= 0) return removeItem(productId);
      setItems((prev) => {
        const next = prev.map((i) => (i.product === productId ? { ...i, quantity } : i));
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

  const { count, subtotal } = useMemo(
    () => ({
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    }),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      count,
      subtotal,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      persist,
    }),
    [items, count, subtotal, addItem, removeItem, updateQuantity, clearCart, persist]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart doit être utilisé dans <CartProvider>');
  return ctx;
}