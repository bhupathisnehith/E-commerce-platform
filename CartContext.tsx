import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import type { CartLine } from "../types";
import { useAuth } from "./AuthContext";

type CartContextValue = {
  cart: CartLine[];
  loading: boolean;
  itemCount: number;
  refresh: () => Promise<void>;
  addToCart: (productId: string) => Promise<void>;
  setQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
};

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setCart([]);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get<{ cart: CartLine[] }>("/cart", true);
      setCart(res.cart);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function addToCart(productId: string) {
    await api.post("/cart", { productId }, true);
    await refresh();
  }

  async function setQuantity(productId: string, quantity: number) {
    await api.put("/cart", { productId, quantity }, true);
    await refresh();
  }

  async function removeFromCart(productId: string) {
    await api.delete("/cart", { productId }, true);
    await refresh();
  }

  const itemCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <CartContext.Provider
      value={{ cart, loading, itemCount, refresh, addToCart, setQuantity, removeFromCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
