import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapPin, CheckCircle2 } from "lucide-react";
import Navone from "../../components/Home/Nav/Navone";
import Footer from "../../components/Home/Footer";
import ShopHeaderBar from "../../components/Shop/ShopHeaderBar";
import { useCart } from "../../context/CartContext";
import { fetchShopSettings, formatINR, placeShopOrder } from "../../api/shopApi";

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { items, subtotal, clearCart } = useCart();

  const [settings, setSettings] = useState(null);
  const [form, setForm] = useState({
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    pickup_method: "gym_pickup",
    customer_note: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchShopSettings()
      .then((res) => setSettings(res.data))
      .catch(() => {});
  }, []);

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-black text-white">
        <Navone />
        <ShopHeaderBar backTo="/shop" backLabel="Back to Shop" />
        <main className="max-w-xl mx-auto px-6 py-24 text-center space-y-4">
          <h1 className="text-3xl font-bold">Nothing to checkout</h1>
          <Link
            to="/shop"
            className="inline-block bg-red-600 text-white rounded-full px-8 py-3 text-xs font-bold uppercase tracking-[0.2em]"
          >
            Browse Products
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const payload = {
        ...form,
        items: items.map((it) => ({
          product_id: it.product_id,
          product_variant_id: it.product_variant_id,
          quantity: it.quantity,
        })),
      };
      const res = await placeShopOrder(payload);
      clearCart();
      navigate(`/order-confirmation/${res.data.order_number}`, {
        state: { order: res.data },
      });
    } catch (err) {
      if (err?.errors) {
        const first = Object.values(err.errors).flat()[0];
        setError(first || err.message || "Please check your details.");
      } else {
        setError(err?.message || "Could not place your order. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <Navone />
      <ShopHeaderBar backTo="/cart" backLabel="Back to Cart" />

      <main className="max-w-[1280px] mx-auto px-5 sm:px-8 md:px-12 py-12 lg:py-16">
        <h1 className="text-4xl sm:text-5xl font-extrabold uppercase font-[t2] mb-10">
          Pickup <span className="text-red-600">Checkout</span>
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 rounded-3xl border border-white/12 bg-[#0a0a0a] p-6 sm:p-10 space-y-6"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 block mb-2">
                  Full Name *
                </label>
                <input
                  required
                  type="text"
                  value={form.customer_name}
                  onChange={(e) => setForm((p) => ({ ...p, customer_name: e.target.value }))}
                  placeholder="Enter your name"
                  className="w-full bg-black border border-white/15 focus:border-red-600 rounded-xl px-4 py-3 text-sm outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 block mb-2">
                  Mobile Number *
                </label>
                <input
                  required
                  type="tel"
                  value={form.customer_phone}
                  onChange={(e) => setForm((p) => ({ ...p, customer_phone: e.target.value }))}
                  placeholder="e.g. 9876543210"
                  className="w-full bg-black border border-white/15 focus:border-red-600 rounded-xl px-4 py-3 text-sm outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 block mb-2">
                Email Address (Optional)
              </label>
              <input
                type="email"
                value={form.customer_email}
                onChange={(e) => setForm((p) => ({ ...p, customer_email: e.target.value }))}
                placeholder="you@example.com"
                className="w-full bg-black border border-white/15 focus:border-red-600 rounded-xl px-4 py-3 text-sm outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 block mb-3">
                Pickup Option
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    value: "gym_pickup",
                    title: "Collect from ManFlag Fitness",
                    desc: "Pay & collect directly at the front desk.",
                  },
                  {
                    value: "contact_for_pickup",
                    title: "Contact for Pickup Timing",
                    desc: "Our team will call to arrange pickup.",
                  },
                ].map((opt) => {
                  const active = form.pickup_method === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, pickup_method: opt.value }))}
                      className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                        active
                          ? "border-red-600 bg-red-600/10"
                          : "border-white/15 hover:border-white/35"
                      }`}
                    >
                      <p className="text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                        {active && <CheckCircle2 size={14} className="text-red-500" />}
                        {opt.title}
                      </p>
                      <p className="text-[11px] text-white/55 mt-1">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 block mb-2">
                Note (Optional)
              </label>
              <textarea
                rows={3}
                value={form.customer_note}
                onChange={(e) => setForm((p) => ({ ...p, customer_note: e.target.value }))}
                placeholder="Preferred pickup day/time or special note..."
                className="w-full bg-black border border-white/15 focus:border-red-600 rounded-xl px-4 py-3 text-sm outline-none resize-none"
              />
            </div>

            <div className="rounded-2xl border border-white/10 bg-black p-4 flex items-start gap-3 text-xs text-white/70">
              <MapPin size={16} className="text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-white">Payment: Pay at Gym / Cash on Collection</p>
                <p className="text-white/50 mt-0.5">
                  {settings?.shop_address || "ManFlag Fitness, Kusur, Maharashtra"}
                </p>
              </div>
            </div>

            {error && (
              <p className="text-xs text-red-400 bg-red-600/10 border border-red-600/30 rounded-xl px-4 py-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-red-600 hover:bg-white hover:text-black text-white rounded-full py-4 text-xs font-bold uppercase tracking-[0.22em] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Placing Order..." : `Place Pickup Order · ${formatINR(subtotal)}`}
            </button>
          </form>

          {/* ORDER SUMMARY */}
          <div className="lg:col-span-5 rounded-3xl border border-white/12 bg-[#0a0a0a] p-6 sm:p-8 space-y-5">
            <h2 className="text-lg font-bold uppercase tracking-wider">Items in Order</h2>
            <div className="divide-y divide-white/10">
              {items.map((item) => (
                <div key={item.key} className="py-3.5 flex justify-between gap-4 text-sm">
                  <div>
                    <p className="font-semibold text-white">{item.name}</p>
                    <p className="text-xs text-white/50">
                      {item.variant_label ? `${item.variant_label} · ` : ""}Qty {item.quantity}
                    </p>
                  </div>
                  <p className="font-bold shrink-0">
                    {formatINR(item.unit_price * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
            <div className="border-t border-white/10 pt-4 flex justify-between text-xl font-extrabold">
              <span>Total</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            <p className="text-[11px] text-white/45">
              Final prices and stock are revalidated on the server when your order is placed.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
