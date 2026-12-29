import React from "react";
import { Link } from "react-router-dom";
import { Trash2, Minus, Plus, ShoppingBag, ArrowRight } from "lucide-react";
import Navone from "../../components/Home/Nav/Navone";
import Footer from "../../components/Home/Footer";
import ShopHeaderBar from "../../components/Shop/ShopHeaderBar";
import { useCart } from "../../context/CartContext";
import { formatINR, resolveImageUrl } from "../../api/shopApi";

export default function CartPage() {
  const { items, updateQuantity, removeItem, subtotal, totalCount } = useCart();

  return (
    <div className="min-h-screen bg-black text-white">
      <Navone />
      <ShopHeaderBar backTo="/shop" backLabel="Continue Shopping" />

      <main className="max-w-[1280px] mx-auto px-5 sm:px-8 md:px-12 py-12 lg:py-16">
        <h1 className="text-4xl sm:text-5xl font-extrabold uppercase font-[t2] mb-10">
          Your <span className="text-red-600">Cart</span>
        </h1>

        {items.length === 0 ? (
          <div className="text-center py-20 border border-white/10 rounded-3xl bg-[#080808] space-y-4">
            <ShoppingBag size={42} className="text-white/25 mx-auto" />
            <p className="text-xl font-bold">Your cart is empty</p>
            <p className="text-sm text-white/50">
              Browse supplements, gear, and essentials available for pickup at ManFlag Fitness.
            </p>
            <Link
              to="/shop"
              className="inline-block mt-4 bg-red-600 hover:bg-white hover:text-black text-white rounded-full px-8 py-3.5 text-xs font-bold uppercase tracking-[0.2em] transition-colors"
            >
              Explore Shop
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* ITEMS */}
            <div className="lg:col-span-8 space-y-4">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-col sm:flex-row sm:items-center gap-5 p-5 rounded-2xl border border-white/10 bg-[#0a0a0a]"
                >
                  <Link
                    to={`/shop/product/${item.slug}`}
                    className="w-24 h-24 rounded-xl overflow-hidden bg-[#151515] shrink-0"
                  >
                    {item.image_url ? (
                      <img
                        src={resolveImageUrl(item.image_url)}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : null}
                  </Link>

                  <div className="flex-1 min-w-0">
                    <Link to={`/shop/product/${item.slug}`}>
                      <h3 className="font-bold text-base hover:text-red-500 transition-colors truncate">
                        {item.name}
                      </h3>
                    </Link>
                    {item.variant_label && (
                      <p className="text-xs text-white/55 mt-0.5">{item.variant_label}</p>
                    )}
                    <p className="text-sm font-semibold text-white/85 mt-2">
                      {formatINR(item.unit_price)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5">
                    <div className="inline-flex items-center border border-white/20 rounded-full">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-white/10 rounded-l-full cursor-pointer"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-9 text-center text-xs font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        disabled={item.quantity >= item.max_stock}
                        className="w-8 h-8 flex items-center justify-center hover:bg-white/10 rounded-r-full disabled:opacity-30 cursor-pointer"
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    <div className="text-right min-w-[78px]">
                      <p className="text-sm font-extrabold">
                        {formatINR(item.unit_price * item.quantity)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      aria-label="Remove item"
                      className="text-white/40 hover:text-red-500 transition-colors cursor-pointer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* SUMMARY */}
            <div className="lg:col-span-4 rounded-3xl border border-white/12 bg-[#0a0a0a] p-7 space-y-5 lg:sticky lg:top-28">
              <h2 className="text-lg font-bold uppercase tracking-wider">Order Summary</h2>
              <div className="space-y-3 text-sm border-y border-white/10 py-5">
                <div className="flex justify-between text-white/65">
                  <span>Items ({totalCount})</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-white/65">
                  <span>Pickup</span>
                  <span className="text-emerald-400">Free (At Gym)</span>
                </div>
              </div>
              <div className="flex justify-between text-xl font-extrabold">
                <span>Total</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              <p className="text-[11px] text-white/45 leading-relaxed">
                Pay at the ManFlag Fitness front desk when you collect your order.
              </p>
              <Link
                to="/checkout"
                className="w-full inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-white hover:text-black text-white rounded-full py-4 text-xs font-bold uppercase tracking-[0.2em] transition-colors"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
