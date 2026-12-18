// src/context/CartContext.jsx — the shopping bag, kept in sync with live product data.
import React, { useEffect, useMemo, useState } from "react";
import { CartContext, useStore } from "./contexts";

// The bag stores a light snapshot; price, name and stock always come from the live catalog.
const snapshot = (p) => ({ id: p.id, name: p.name, price: p.price, category: p.category });

const loadCart = () => {
  try {
    const stored = JSON.parse(localStorage.getItem("jewelry_cart") || "[]");
    return Array.isArray(stored)
      ? stored.filter((i) => i && Number.isFinite(i.id) && i.quantity > 0).map((i) => ({ ...snapshot(i), quantity: Math.floor(i.quantity) }))
      : [];
  } catch {
    return [];
  }
};

export const CartProvider = ({ children }) => {
  const { products, productsReady } = useStore();
  const [rawCart, setCart] = useState(loadCart);
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem("jewelry_cart", JSON.stringify(rawCart));
    } catch {
      /* storage unavailable */
    }
  }, [rawCart]);

  // What the customer actually sees and pays for: once the catalog has loaded, prices
  // and names come from the live products, quantities are capped at stock, and pieces
  // that were deleted, hidden or sold out are left out.
  const cart = useMemo(() => {
    if (!productsReady) return rawCart;
    const byId = new Map(products.map((p) => [p.id, p]));
    return rawCart
      .map((item) => {
        const p = byId.get(item.id);
        if (!p || p.stock <= 0) return null;
        return { ...snapshot(p), quantity: Math.min(item.quantity, p.stock) };
      })
      .filter(Boolean);
  }, [rawCart, products, productsReady]);

  const toggleCart = () => setIsCartOpen((prev) => !prev);
  const openCart = () => setIsCartOpen(true);
  const closeCart = () => setIsCartOpen(false);

  const addToCart = (product, qty = 1, { open = true } = {}) => {
    const max = Number.isFinite(product.stock) ? product.stock : Infinity;
    if (max <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...snapshot(product), quantity: Math.min(max, item.quantity + qty) }
            : item
        );
      }
      return [...prev, { ...snapshot(product), quantity: Math.min(max, qty) }];
    });
    if (open) setIsCartOpen(true);
  };

  const removeFromCart = (id) => setCart((prev) => prev.filter((item) => item.id !== id));

  const updateQuantity = (id, quantity, max = Infinity) => {
    if (quantity <= 0) {
      removeFromCart(id);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: Math.min(max, quantity) } : item))
    );
  };

  const clearCart = () => setCart([]);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        count,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        subtotal,
        isCartOpen,
        toggleCart,
        openCart,
        closeCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
