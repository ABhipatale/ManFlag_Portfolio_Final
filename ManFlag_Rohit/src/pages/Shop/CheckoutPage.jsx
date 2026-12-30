import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapPin } from "lucide-react";
import { redPill, ShopField, ShopLayout, StoreClosed } from "../../components/Shop/shopUi";
import { useCart } from "../../context/CartContext";
import { useCartCheck } from "../../hooks/useCartCheck";
import { useRequestRef } from "../../hooks/useRequestRef";
import { useShopPage, useShopSettings } from "../../hooks/useShopPage";
import { formatINR, placeShopOrder } from "../../api/shopApi";
import { isMobileNumber, rememberCustomer, rememberedCustomer } from "../../lib/customer";
import { errorText } from "../../lib/orders";
import { useLang } from "../../i18n/LanguageContext";
import { serverText } from "../../i18n/serverText";

const FIELDS = ["customer_name", "customer_phone", "customer_email", "customer_note"];

const PICKUP = [
  ["gym_pickup", "I will come to the gym", "Collect and pay during opening hours."],
  ["contact_for_pickup", "Call me first", "We call you to fix a pickup time."],
];

export default function CheckoutPage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const { items, subtotal, clearCart } = useCart();
  const check = useCartCheck();
  const settings = useShopSettings();
  const refFor = useRequestRef();
  useShopPage({ title: `${t("Checkout")} | ManFlag Fitness`, noindex: true });

  const [saved] = useState(rememberedCustomer);
  const [form, setForm] = useState({
    customer_name: saved.name || "",
    customer_phone: saved.phone || "",
    customer_email: saved.email || "",
    pickup_method: "gym_pickup",
    customer_note: "",
  });
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const bind = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: (e) => {
      setForm((f) => ({ ...f, [name]: e.target.value }));
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    },
  });

  if (items.length === 0) {
    return (
      <ShopLayout backTo="/shop" backLabel="Back to Shop" className="max-w-xl mx-auto px-6 py-24 text-center space-y-6">
        <h1 className="text-3xl font-bold">{t("Your cart is empty")}</h1>
        <Link to="/shop" className={redPill}>{t("Browse Products")}</Link>
      </ShopLayout>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setProblem("");
    if (!isMobileNumber(form.customer_phone)) {
      setErrors({ customer_phone: t("Please enter a valid 10-digit mobile number.") });
      document.getElementById("field-customer_phone")?.focus();
      return;
    }

    const order = {
      ...form,
      items: items.map((it) => ({ product_id: it.product_id, product_variant_id: it.product_variant_id, quantity: it.quantity })),
    };
    setSubmitting(true);
    try {
      const { data } = await placeShopOrder({ ...order, client_ref: refFor(order) });
      rememberCustomer(remember ? { name: form.customer_name, phone: form.customer_phone, email: form.customer_email } : null);
      navigate(`/order-confirmation/${data.order_number}`, { replace: true, state: { order: data } });
      clearCart();
    } catch (err) {
      const fieldErrors = Object.fromEntries(FIELDS.filter((f) => err?.errors?.[f]).map((f) => [f, serverText(t, err.errors[f][0])]));
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) {
        setProblem(serverText(t, errorText(err, "Could not place your order. Please try again.")));
        check.recheck();
      }
      setSubmitting(false);
    }
  };

  const itemProblems = Object.keys(check.problems).length > 0;

  return (
    <ShopLayout backTo="/cart" backLabel="Back to Cart" className="max-w-[1280px] mx-auto px-5 sm:px-8 md:px-12 py-10 lg:py-16">
      <h1 className="text-4xl sm:text-5xl display mb-8">
        {t("Your")} <span className="text-red-600">{t("order")}</span>
      </h1>

      {!check.open ? <StoreClosed settings={settings} /> : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form onSubmit={submit} className="lg:col-span-7 rounded-3xl border border-white/12 bg-[#0a0a0a] p-5 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <ShopField label={t("Your name")} required autoComplete="name" maxLength={255} {...bind("customer_name")} />
              <ShopField label={t("Mobile number")} required type="tel" inputMode="tel" autoComplete="tel" placeholder={t("10-digit number")} {...bind("customer_phone")} />
            </div>
            <ShopField label={t("Email (optional)")} type="email" autoComplete="email" {...bind("customer_email")} />

            <fieldset>
              <legend className="text-sm text-white/75 mb-2">{t("How will you collect?")}</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PICKUP.map(([value, title, text]) => (
                  <label key={value} className="flex gap-3 p-4 rounded-2xl border border-white/15 has-checked:border-red-600 has-checked:bg-red-600/10 has-focus-visible:outline-2 cursor-pointer transition-colors">
                    <input type="radio" name="pickup_method" value={value} checked={form.pickup_method === value} onChange={() => setForm((f) => ({ ...f, pickup_method: value }))} className="accent-red-600 mt-1" />
                    <span>
                      <span className="block text-sm font-bold">{t(title)}</span>
                      <span className="block text-sm text-white/60 mt-0.5">{t(text)}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <ShopField label={t("Note (optional)")} multiline rows={2} maxLength={1000} placeholder={t("For example, when you will come")} {...bind("customer_note")} />

            <label className="flex items-center gap-3 min-h-11 text-sm text-white/75 cursor-pointer">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="w-5 h-5 accent-red-600" />
              {t("Remember my details on this device")}
            </label>

            {problem && <p role="alert" className="text-sm text-red-300 bg-red-600/10 border border-red-600/40 rounded-xl px-4 py-3">{problem}</p>}
            {itemProblems && (
              <p role="alert" className="text-sm text-red-300 bg-red-600/10 border border-red-600/40 rounded-xl px-4 py-3">
                {t("Some items are no longer available in this quantity.")} <Link to="/cart" className="font-semibold underline underline-offset-4">{t("Update your cart")}</Link>
              </p>
            )}

            <button type="submit" disabled={submitting || itemProblems} className={`${redPill} w-full`}>
              {submitting ? t("Placing order…") : `${t("Place order")} · ${formatINR(subtotal)}`}
            </button>
            <p className="text-sm text-white/60 text-center">{t("You pay at the gym when you collect.")}</p>
          </form>

          <aside className="lg:col-span-5 rounded-3xl border border-white/12 bg-[#0a0a0a] p-5 sm:p-8 space-y-4 lg:sticky lg:top-28">
            <ul className="divide-y divide-white/10">
              {items.map((item) => (
                <li key={item.key} className="py-3 first:pt-0 flex justify-between gap-4 text-sm">
                  <div>
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-white/55 mt-0.5">{item.variant_label ? `${item.variant_label} · ` : ""}{t("Qty")} {item.quantity}</p>
                    {check.problems[item.key] && <p className="text-red-400 mt-0.5">{serverText(t, check.problems[item.key])}</p>}
                    {check.oldPrices[item.key] !== undefined && Number(check.oldPrices[item.key]) !== Number(item.unit_price) && (
                      <p className="text-amber-300 mt-0.5">{t("Price changed from {price}", { price: formatINR(check.oldPrices[item.key]) })}</p>
                    )}
                  </div>
                  <p className="font-bold tabular-nums shrink-0">{formatINR(item.unit_price * item.quantity)}</p>
                </li>
              ))}
            </ul>
            <div className="border-t border-white/10 pt-4 flex justify-between text-xl font-extrabold">
              <span>{t("Total")}</span>
              <span className="tabular-nums">{formatINR(subtotal)}</span>
            </div>
            {settings?.shop_address && (
              <p className="flex items-start gap-3 text-sm text-white/65 border-t border-white/10 pt-4">
                <MapPin size={17} className="text-red-500 shrink-0 mt-0.5" />
                <span>{settings.shop_address}{settings.opening_hours && <span className="block mt-1">{settings.opening_hours}</span>}</span>
              </p>
            )}
          </aside>
        </div>
      )}
    </ShopLayout>
  );
}
