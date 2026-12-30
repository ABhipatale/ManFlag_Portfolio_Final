import { useCallback, useEffect, useRef, useState } from "react";
import { checkCart } from "../api/shopApi";
import { useCart } from "../context/CartContext";

/**
 * Compares the saved cart with the server's current prices and stock.
 * A cart can be days old, so this runs whenever the cart or checkout is opened or changed.
 */
export function useCartCheck() {
  const { items, applyServerCheck } = useCart();
  const [result, setResult] = useState({ key: null, open: true, problems: {}, oldPrices: {} });
  const [version, setVersion] = useState(0);
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  });

  const key = items.length ? `${version}|${items.map((i) => `${i.key}x${i.quantity}`).join()}` : null;

  useEffect(() => {
    if (!key) return;
    let live = true;
    const timer = setTimeout(() => {
      const sent = itemsRef.current;
      checkCart(sent.map((i) => ({ product_id: i.product_id, product_variant_id: i.product_variant_id, quantity: i.quantity })))
        .then((res) => {
          if (!live) return;
          const problems = {};
          const changed = {};
          res.data.forEach((row, n) => {
            if (row.problem) problems[sent[n].key] = row.problem;
            if (row.unit_price !== null && row.unit_price !== Number(sent[n].unit_price)) changed[sent[n].key] = sent[n].unit_price;
          });
          setResult((prev) => ({ key, open: res.store_open, problems, oldPrices: { ...prev.oldPrices, ...changed } }));
          applyServerCheck(res.data);
        })
        // Offline: let the customer continue, the server checks again when the order is placed
        .catch(() => live && setResult((prev) => ({ ...prev, key })));
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key, applyServerCheck]);

  const recheck = useCallback(() => setVersion((v) => v + 1), []);
  const checking = key !== null && result.key !== key;
  return { ...result, checking, recheck, canOrder: result.open && !checking && Object.keys(result.problems).length === 0 };
}
