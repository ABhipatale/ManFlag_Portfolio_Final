import React from "react";
import { Link } from "react-router-dom";
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight } from "lucide-react";
import { redPill, ShopLayout, StoreClosed } from "../../components/Shop/shopUi";
import { useCart } from "../../context/CartContext";
import { useCartCheck } from "../../hooks/useCartCheck";
import { useShopPage, useShopSettings } from "../../hooks/useShopPage";
import { formatINR, resolveImageUrl } from "../../api/shopApi";
import { useLang } from "../../i18n/LanguageContext";
import { serverText } from "../../i18n/serverText";

function CartItem({ item, problem, oldPrice, onQuantity, onRemove }) {
  const { t } = useLang();
  const priceChanged = oldPrice !== undefined && Number(oldPrice) !== Number(item.unit_price);
  return (
    <li className={`flex gap-4 p-4 sm:p-5 rounded-2xl border bg-[#0a0a0a] ${problem ? "border-red-500/60" : "border-white/10"}`}>
      <Link to={`/shop/product/${item.slug}`} className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-[#151515] shrink-0">
        {item.image_url && <img src={resolveImageUrl(item.image_url)} alt={item.name} className="w-full h-full object-cover" />}
      </Link>

      <div className="flex-1 min-w-0">
        <div className="flex justify-between gap-3">
          <Link to={`/shop/product/${item.slug}`} className="font-bold text-base hover:text-red-500 transition-colors line-clamp-2">{item.name}</Link>
          <p className="font-extrabold tabular-nums shrink-0">{formatINR(item.unit_price * item.quantity)}</p>
        </div>
        <p className="text-sm text-white/55 mt-0.5">{item.variant_label ? `${item.variant_label} · ` : ""}{formatINR(item.unit_price)} {t("each")}</p>
        {priceChanged && <p className="text-sm text-amber-300 mt-1">{t("Price changed from {price}", { price: formatINR(oldPrice) })}</p>}
        {problem && (
          <p role="alert" className="text-sm text-red-400 mt-1">
            {serverText(t, problem)}.{" "}
            {item.max_stock > 0 && (
              <button type="button" onClick={() => onQuantity(item.max_stock)} className="underline underline-offset-4 font-semibold cursor-pointer">{t("Change to {n}", { n: item.max_stock })}</button>
            )}
          </p>
        )}

        <div className="flex items-center justify-between mt-3">
          <div className="inline-flex items-center border border-white/20 rounded-full">
            <button type="button" aria-label={t("One less {name}", { name: item.name })} disabled={item.quantity <= 1} onClick={() => onQuantity(item.quantity - 1)} className="w-11 h-11 flex items-center justify-center hover:bg-white/10 rounded-l-full disabled:opacity-30 cursor-pointer"><Minus size={14} /></button>
            <span className="w-8 text-center text-sm font-bold" aria-live="polite">{item.quantity}</span>
            <button type="button" aria-label={t("One more {name}", { name: item.name })} disabled={item.quantity >= item.max_stock} onClick={() => onQuantity(item.quantity + 1)} className="w-11 h-11 flex items-center justify-center hover:bg-white/10 rounded-r-full disabled:opacity-30 cursor-pointer"><Plus size={14} /></button>
          </div>
          <button type="button" onClick={onRemove} aria-label={t("Remove {name}", { name: item.name })} className="w-11 h-11 flex items-center justify-center text-white/50 hover:text-red-500 transition-colors cursor-pointer"><Trash2 size={18} /></button>
        </div>
      </div>
    </li>
  );
}

export default function CartPage() {
  const { t } = useLang();
  const { items, updateQuantity, removeItem, subtotal, totalCount } = useCart();
  const check = useCartCheck();
  const settings = useShopSettings();
  useShopPage({ title: `${t("Your Cart")} | ManFlag Fitness`, noindex: true });

  return (
    <ShopLayout backTo="/shop" backLabel="Continue Shopping" className="max-w-[1280px] mx-auto px-5 sm:px-8 md:px-12 py-10 lg:py-16">
      <h1 className="text-4xl sm:text-5xl display mb-8">
        {t("Your")} <span className="text-red-600">{t("cart")}</span>
      </h1>

      {items.length === 0 ? (
        <div className="text-center py-20 px-6 border border-white/10 rounded-3xl bg-[#080808] space-y-4">
          <ShoppingBag size={42} className="text-white/25 mx-auto" />
          <p className="text-xl font-bold">{t("Your cart is empty")}</p>
          <p className="text-sm text-white/60">{t("Order supplements and gym essentials online and collect them at ManFlag Fitness.")}</p>
          <Link to="/shop" className={redPill}>{t("Explore Shop")}</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            {!check.open && <StoreClosed settings={settings} />}
            <ul className="space-y-3">
              {items.map((item) => (
                <CartItem key={item.key} item={item} problem={check.problems[item.key]} oldPrice={check.oldPrices[item.key]} onQuantity={(q) => updateQuantity(item.key, q)} onRemove={() => removeItem(item.key)} />
              ))}
            </ul>
          </div>

          <div className="lg:col-span-4 rounded-3xl border border-white/12 bg-[#0a0a0a] p-6 sm:p-7 space-y-5 lg:sticky lg:top-28">
            <div className="flex justify-between text-sm text-white/65">
              <span>{t(totalCount === 1 ? "{n} item, pickup at gym" : "{n} items, pickup at gym", { n: totalCount })}</span>
              <span className="text-emerald-400">{t("Free")}</span>
            </div>
            <div className="flex justify-between text-2xl font-extrabold border-t border-white/10 pt-4">
              <span>{t("Total")}</span>
              <span className="tabular-nums">{formatINR(subtotal)}</span>
            </div>
            <p className="text-sm text-white/60">{t("No online payment. Pay at the gym when you collect.")}</p>
            {check.canOrder ? (
              <Link to="/checkout" className={`${redPill} w-full`}>{t("Continue")} <ArrowRight size={15} /></Link>
            ) : (
              <button type="button" disabled className={`${redPill} w-full`}>{check.checking ? t("Checking stock…") : check.open ? t("Fix items marked in red") : t("Store is closed")}</button>
            )}
          </div>
        </div>
      )}
    </ShopLayout>
  );
}
