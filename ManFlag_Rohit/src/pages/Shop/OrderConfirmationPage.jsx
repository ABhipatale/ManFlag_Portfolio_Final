import React, { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CheckCircle2, MapPin, Phone } from "lucide-react";
import Navone from "../../components/Home/Nav/Navone";
import Footer from "../../components/Home/Footer";
import ShopHeaderBar from "../../components/Shop/ShopHeaderBar";
import { fetchShopSettings, formatINR, lookupShopOrder } from "../../api/shopApi";

export default function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const location = useLocation();

  const [order, setOrder] = useState(location.state?.order || null);
  const [settings, setSettings] = useState(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [lookupError, setLookupError] = useState("");

  useEffect(() => {
    fetchShopSettings()
      .then((res) => setSettings(res.data))
      .catch(() => {});
  }, []);

  const handleLookup = async (e) => {
    e.preventDefault();
    setLookupError("");
    try {
      const res = await lookupShopOrder(orderNumber, phoneInput);
      setOrder(res.data);
    } catch {
      setLookupError("No matching order found for that mobile number.");
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <Navone />
      <ShopHeaderBar backTo="/shop" backLabel="Back to Shop" />

      <main className="max-w-2xl mx-auto px-5 sm:px-8 py-14 lg:py-20">
        {!order ? (
          <div className="rounded-3xl border border-white/12 bg-[#0a0a0a] p-8 space-y-5">
            <h1 className="text-2xl font-bold">Order {orderNumber}</h1>
            <p className="text-sm text-white/60">
              Enter the mobile number used for this order to view your confirmation details.
            </p>
            <form onSubmit={handleLookup} className="space-y-4">
              <input
                required
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="Mobile number"
                className="w-full bg-black border border-white/15 rounded-xl px-4 py-3 text-sm outline-none focus:border-red-600"
              />
              {lookupError && <p className="text-xs text-red-400">{lookupError}</p>}
              <button
                type="submit"
                className="bg-red-600 text-white rounded-full px-8 py-3 text-xs font-bold uppercase tracking-[0.2em] cursor-pointer"
              >
                View Order
              </button>
            </form>
          </div>
        ) : (
          <div className="rounded-3xl border border-white/15 bg-[#0a0a0a] p-7 sm:p-10 space-y-8">
            <div className="text-center space-y-3">
              <CheckCircle2 size={52} className="text-emerald-400 mx-auto" />
              <p className="text-[11px] font-mono uppercase tracking-[0.28em] text-red-500">
                Order Received
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold font-[t2]">
                Thank You, {order.customer_name}!
              </h1>
              <div className="inline-block bg-black border border-white/15 rounded-2xl px-5 py-2.5 text-sm font-mono tracking-widest text-white">
                Order ID: <span className="text-red-500 font-bold">{order.order_number}</span>
              </div>
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-amber-400">
                Status: {String(order.order_status).replace(/_/g, " ")}
              </p>
            </div>

            <div className="border-y border-white/10 py-6 space-y-3">
              <h2 className="text-xs font-mono uppercase tracking-[0.24em] text-white/50">
                Ordered Items
              </h2>
              {order.items?.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>
                    {item.product_name}
                    {item.variant_label ? ` (${item.variant_label})` : ""} × {item.quantity}
                  </span>
                  <span className="font-bold">{formatINR(item.line_total)}</span>
                </div>
              ))}
              <div className="flex justify-between text-lg font-extrabold pt-3 border-t border-white/10">
                <span>Total Payable at Pickup</span>
                <span>{formatINR(order.total_amount)}</span>
              </div>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-white/70">
              <div className="flex items-start gap-3">
                <MapPin size={16} className="text-red-500 shrink-0 mt-0.5" />
                <p>
                  {settings?.pickup_instructions ||
                    "Show your Order ID at the ManFlag Fitness front desk to pay and collect your order."}{" "}
                  {settings?.shop_address && (
                    <span className="block text-white/45 mt-1">{settings.shop_address}</span>
                  )}
                </p>
              </div>
              {settings?.contact_number && (
                <div className="flex items-center gap-3">
                  <Phone size={16} className="text-red-500 shrink-0" />
                  <p>{settings.contact_number}</p>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                to="/shop"
                className="flex-1 text-center bg-red-600 hover:bg-white hover:text-black text-white rounded-full py-3.5 text-xs font-bold uppercase tracking-[0.2em] transition-colors"
              >
                Continue Shopping
              </Link>
              <Link
                to="/"
                className="flex-1 text-center border border-white/20 hover:border-white text-white rounded-full py-3.5 text-xs font-bold uppercase tracking-[0.2em] transition-colors"
              >
                Back to Home
              </Link>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
