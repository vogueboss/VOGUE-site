import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "vogue-cart-items";

const CartContext = createContext({
  items: [],
  count: 0,
  addItem: () => {},
  removeItem: () => {},
  updateQuantity: () => {},
  clear: () => {},
});

function normalizeItem(item) {
  if (!item || typeof item !== "object") return null;
  const id = item.id;
  if (typeof id !== "string" || !id) return null;
  const quantity = Math.min(9, Math.max(1, Math.round(Number(item.quantity) || 1)));
  const size = typeof item.size === "string" && item.size ? item.size : null;
  return { id, size, quantity };
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.map(normalizeItem).filter(Boolean);
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors and keep working in memory.
    }
  }, [items]);

  const addItem = useCallback((product, quantityOrOptions = 1) => {
    if (!product || !product.id) return;
    let quantity = 1;
    let size = null;
    if (typeof quantityOrOptions === "number") {
      quantity = quantityOrOptions;
    } else if (quantityOrOptions && typeof quantityOrOptions === "object") {
      quantity = quantityOrOptions.quantity ?? 1;
      size = quantityOrOptions.size ?? null;
    }
    const nextQuantity = Math.min(9, Math.max(1, Math.round(Number(quantity) || 1)));
    setItems((current) => {
      const index = current.findIndex(
        (item) => item.id === product.id && (item.size ?? null) === (size ?? null),
      );
      if (index >= 0) {
        return current.map((item, i) =>
          i === index
            ? { ...item, quantity: Math.min(9, (item.quantity || 0) + nextQuantity) }
            : item,
        );
      }
      return [...current, { id: product.id, size, quantity: nextQuantity }];
    });
  }, []);

  const removeItem = useCallback((productId, size) => {
    setItems((current) =>
      current.filter((item) => {
        if (item.id !== productId) return true;
        if (size === undefined) return false;
        return (item.size ?? null) !== (size ?? null);
      }),
    );
  }, []);

  const updateQuantity = useCallback((productId, size, quantity) => {
    const nextQuantity = Math.min(9, Math.max(1, Math.round(Number(quantity) || 1)));
    setItems((current) =>
      current.map((item) => {
        if (item.id !== productId) return item;
        if (size !== undefined && (item.size ?? null) !== (size ?? null)) return item;
        return { ...item, quantity: nextQuantity };
      }),
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const count = useMemo(
    () => items.reduce((total, item) => total + (item.quantity || 0), 0),
    [items],
  );

  const value = useMemo(
    () => ({ items, count, addItem, removeItem, updateQuantity, clear }),
    [items, count, addItem, removeItem, updateQuantity, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  return useContext(CartContext);
}
