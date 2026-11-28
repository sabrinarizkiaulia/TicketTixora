// context/CartContext.tsx
import React, { createContext, useContext, useState } from 'react';

export interface CartItem {
  concertId: number;
  categoryId: number;
  categoryName: string;
  price: number;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  add: (item: CartItem) => void;
  clear: () => void;
  total: number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const add = (item: CartItem) => setItems((prev) => [...prev, item]);
  const clear = () => setItems([]);
  const total = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  return <CartContext.Provider value={{ items, add, clear, total }}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart harus di dalam CartProvider');
  return ctx;
}