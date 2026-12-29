import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const CART_KEY = "manflag_cart_v1";
const CartContext = createContext(null);

const makeKey = (productId, variantId) =>
  `${productId}::${variantId ?? "base"}`;

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // ignore storage quota errors
    }
  }, [items]);

  const addItem = (product, variant = null, quantity = 1) => {
    const qty = Math.max(1, Number(quantity) || 1);
    const maxStock = Number(
      variant ? variant.available_stock : product.available_stock
    );
    if (maxStock <= 0) return false;

    const key = makeKey(product.id, variant?.id);
    const primaryImg =
      product.images?.find((img) => img.is_primary)?.image_url ||
      product.images?.[0]?.image_url ||
      null;

    setItems((prev) => {
      const existing = prev.find((it) => it.key === key);
      if (existing) {
        const nextQty = Math.min(maxStock, existing.quantity + qty);
        return prev.map((it) =>
          it.key === key ? { ...it, quantity: nextQty, max_stock: maxStock } : it
        );
      }
      return [
        ...prev,
        {
          key,
          product_id: product.id,
          product_variant_id: variant?.id ?? null,
          slug: product.slug,
          name: product.name,
          brand: product.brand || "",
          variant_label: variant?.label || null,
          unit_price: Number(variant ? variant.selling_price : product.selling_price),
          image_url: primaryImg,
          quantity: Math.min(maxStock, qty),
          max_stock: maxStock,
        },
      ];
    });
    return true;
  };

  const updateQuantity = (key, quantity) => {
    setItems((prev) =>
      prev
        .map((it) => {
          if (it.key !== key) return it;
          const clamped = Math.min(it.max_stock || 99, Math.max(0, Number(quantity) || 0));
          return { ...it, quantity: clamped };
        })
        .filter((it) => it.quantity > 0)
    );
  };

  const removeItem = (key) => {
    setItems((prev) => prev.filter((it) => it.key !== key));
  };

  const clearCart = () => setItems([]);

  const subtotal = useMemo(
    () => items.reduce((sum, it) => sum + Number(it.unit_price) * Number(it.quantity), 0),
    [items]
  );

  const totalCount = useMemo(
    () => items.reduce((sum, it) => sum + Number(it.quantity), 0),
    [items]
  );

  const value = {
    items,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    subtotal,
    totalCount,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
};
