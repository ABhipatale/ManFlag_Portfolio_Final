import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Check, CheckCircle2, MapPin, PackageCheck, XCircle } from "lucide-react";
import { ContactButtons, linePill, redPill, ShopField, ShopLayout } from "../../components/Shop/shopUi";
import { useShopPage, useShopSettings } from "../../hooks/useShopPage";
import { formatINR, lookupShopOrder } from "../../api/shopApi";
import { rememberedCustomer } from "../../lib/customer";
import { dueAmount, itemName } from "../../lib/orders";
import { useLang } from "../../i18n/LanguageContext";

const STEPS = [
  ["pending_confirmation", "Received"],
  ["confirmed", "Confirmed"],
  ["ready_for_pickup", "Ready"],
  ["completed", "Collected"],
];

const HEADLINES = {
  pending_confirmation: ["We have your order", "We will check it and get it ready. You can see the status on this page any time."],
  confirmed: ["Your order is confirmed", "We are packing your items."],
  ready_for_pickup: ["Ready for pickup", "Come to the gym and tell us your order number."],
  completed: ["Order collected", "Thank you for shopping with ManFlag Fitness."],
  cancelled: ["This order was cancelled", "Please contact us if you have any questions."],
};

function Progress({ status }) {
  const { t } = useLang();
  const current = STEPS.findIndex(([key]) => key === status);
  return (
    <ol className="grid grid-cols-4" aria-label={t("Order progress")}>
      {STEPS.map(([key, label], i) => {
        const done = i <= current;
        return (
          <li key={key} aria-current={i === current ? "step" : undefined} className="relative text-center">
            {i > 0 && <span className={`absolute top-3.5 right-1/2 w-full h-0.5 ${done ? "bg-emerald-500" : "bg-white/15"}`} />}
            <span className={`relative mx-auto w-7 h-7 rounded-full flex items-center justify-center ${done ? "bg-emerald-500 text-black" : "bg-[#222] text-white/40"}`}>
              {done ? <Check size={15} strokeWidth={3} /> : <span className="text-xs font-bold">{i + 1}</span>}
            </span>
            <span className={`block text-xs sm:text-sm mt-2 ${done ? "text-white" : "text-white/45"}`}>{t(label)}</span>
          </li>
        );
      })}
    </ol>
  );
}

function OrderDetails({ order, settings }) {
  const { t } = useLang();
  const [title, text] = HEADLINES[order.order_status] || HEADLINES.pending_confirmation;
  const cancelled = order.order_status === "cancelled";
  const due = dueAmount(order);
  const Icon = cancelled ? XCircle : order.order_status === "ready_for_pickup" ? PackageCheck : CheckCircle2;

  return (
    <div className="rounded-3xl border border-white/15 bg-[#0a0a0a] p-5 sm:p-10 space-y-8">
      <div className="text-center space-y-3">
        <Icon size={52} className={`mx-auto ${cancelled ? "text-white/40" : "text-emerald-400"}`} />
        <h1 className="text-3xl sm:text-4xl title">{t(title)}</h1>
        <p className="text-white/65">{t(text)}</p>
        <p className="inline-block bg-black border border-white/15 rounded-2xl px-5 py-3">
          <span className="block text-xs text-white/55">{t("Order number")}</span>
          <span className="text-lg font-bold tracking-wide text-red-500 select-all">{order.order_number}</span>
        </p>
      </div>

      {!cancelled && <Progress status={order.order_status} />}

      <div className="border-y border-white/10 py-6 space-y-3">
        {order.items?.map((item) => (
          <div key={item.id} className="flex justify-between gap-4 text-sm">
            <span>{itemName(item)} × {item.quantity}</span>
            <span className="font-bold tabular-nums">{formatINR(item.line_total)}</span>
          </div>
        ))}
        {Number(order.discount_amount) > 0 && (
          <div className="flex justify-between text-sm text-white/65"><span>{t("Discount")}</span><span>− {formatINR(order.discount_amount)}</span></div>
        )}
        <div className="flex justify-between text-lg font-extrabold pt-3 border-t border-white/10">
          <span>{cancelled ? t("Order total") : due > 0 ? t("Pay at the gym") : t("Paid")}</span>
          <span className="tabular-nums">{formatINR(!cancelled && due > 0 ? due : order.total_amount)}</span>
        </div>
      </div>

      {!cancelled && order.order_status !== "completed" && (settings?.shop_address || settings?.pickup_instructions) && (
        <div className="flex items-start gap-3 text-sm text-white/70">
          <MapPin size={18} className="text-red-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            {settings.shop_address && <p className="text-white">{settings.shop_address}</p>}
            {settings.opening_hours && <p>{settings.opening_hours}</p>}
            {settings.pickup_instructions && <p>{settings.pickup_instructions}</p>}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <ContactButtons settings={settings} message={t("Hi ManFlag Fitness, I have a question about my order {n}.", { n: order.order_number })} />
        <Link to="/shop" className={`${redPill} w-full`}>{t("Continue Shopping")}</Link>
      </div>
    </div>
  );
}

/** Serves both /order-confirmation/:orderNumber and /track-order. */
export default function OrderConfirmationPage() {
  const { t } = useLang();
  const { orderNumber } = useParams();
  const { state } = useLocation();
  const settings = useShopSettings();
  const [saved] = useState(rememberedCustomer);
  const [order, setOrder] = useState(state?.order || null);
  const [number, setNumber] = useState(orderNumber || "");
  const [phone, setPhone] = useState(saved.phone || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useShopPage({ title: `${orderNumber ? `${t("Order")} ${orderNumber}` : t("Track Your Order")} | ManFlag Fitness`, noindex: true });

  const load = useCallback((orderNo, mobile) => lookupShopOrder(orderNo.trim().toUpperCase(), mobile).then((res) => setOrder(res.data)), []);

  // Opening or refreshing the page shows the latest status, not the one from checkout
  const knownPhone = state?.order?.customer_phone || saved.phone;
  useEffect(() => {
    if (orderNumber && knownPhone) load(orderNumber, knownPhone).catch(() => {}); // the form or the earlier details stay visible
  }, [orderNumber, knownPhone, load]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await load(number, phone);
    } catch (err) {
      setError(t(err?.message?.startsWith("Unable to connect") ? err.message : "We could not find this order. Check the order number and use the mobile number you ordered with."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ShopLayout backTo="/shop" backLabel="Back to Shop" className="max-w-2xl mx-auto px-5 sm:px-8 py-10 lg:py-20">
      {order ? (
        <>
          <OrderDetails order={order} settings={settings} />
          {!orderNumber && <button type="button" onClick={() => setOrder(null)} className={`${linePill} w-full mt-4`}>{t("Check another order")}</button>}
        </>
      ) : (
        <div className="rounded-3xl border border-white/12 bg-[#0a0a0a] p-5 sm:p-8 space-y-6">
          <div>
            <h1 className="text-3xl sm:text-4xl display">{t("Track your")} <span className="text-red-600">{t("order")}</span></h1>
            <p className="text-white/65 mt-2">{t("Enter your order number and the mobile number you ordered with.")}</p>
          </div>
          <form onSubmit={submit} className="space-y-5">
            <ShopField label={t("Order number")} name="order_number" required autoCapitalize="characters" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="MF-…" />
            <ShopField label={t("Mobile number")} name="phone" required type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
            <button type="submit" disabled={busy} className={`${redPill} w-full`}>{busy ? t("Looking…") : t("Show my order")}</button>
          </form>
        </div>
      )}
    </ShopLayout>
  );
}
