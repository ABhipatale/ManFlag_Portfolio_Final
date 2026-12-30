import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const CART_KEY = "manflag_cart_v1";
const CartContext = createContext(null);

const MAX_PER_ITEM = 50; // same limit as the server

/** A damaged or older saved cart must never stop the website from opening. */
const readCart = (raw) => {
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((it) => it?.key && it.product_id && Number(it.quantity) > 0 && Number.isFinite(Number(it.unit_price))) : [];
  } catch {
    return [];
  }
};

const makeKey = (productId, variantId) =>
  `${productId}::${variantId ?? "base"}`;

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      return readCart(localStorage.getItem(CART_KEY));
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

  // Two open tabs share one cart, so the older tab never brings back what was removed or ordered
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== CART_KEY) return;
      setItems((prev) => (JSON.stringify(prev) === e.newValue ? prev : readCart(e.newValue)));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const addItem = (product, variant = null, quantity = 1) => {
    const qty = Math.max(1, Number(quantity) || 1);
    const maxStock = Math.min(
      MAX_PER_ITEM,
      Number(variant ? variant.available_stock : product.available_stock)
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
          it.key === key
            ? {
                ...it,
                quantity: nextQty,
                max_stock: maxStock,
                unit_price: Number(variant ? variant.selling_price : product.selling_price),
              }
            : it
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

  /** Bring saved prices and stock limits up to date with the server's answer. */
  const applyServerCheck = useCallback((rows) => {
    const byKey = new Map(rows.map((r) => [makeKey(r.product_id, r.product_variant_id), r]));
    setItems((prev) =>
      prev.map((it) => {
        const row = byKey.get(it.key);
        if (!row) return it;
        return {
          ...it,
          unit_price: row.unit_price ?? it.unit_price,
          max_stock: Math.min(MAX_PER_ITEM, row.available_stock),
        };
      })
    );
  }, []);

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
    applyServerCheck,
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
