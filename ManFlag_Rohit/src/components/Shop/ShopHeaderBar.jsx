import React from "react";
import { Link } from "react-router-dom";
import { ShoppingBag, ArrowLeft } from "lucide-react";
import { useCart } from "../../context/CartContext";

export default function ShopHeaderBar({ backTo = "/", backLabel = "Back to Home" }) {
  const { totalCount } = useCart();

  return (
    <div className="w-full border-b border-white/10 bg-[#050505]/90 backdrop-blur-xl pt-24 md:pt-28 pb-4 px-5 sm:px-8 md:px-12 lg:px-16">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
        <Link
          to={backTo}
          className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.2em] text-white/65 hover:text-white transition-colors"
        >
          <ArrowLeft size={14} />
          <span>{backLabel}</span>
        </Link>

        <div className="flex items-center gap-3">
          <Link
            to="/shop"
            className="text-xs font-mono uppercase tracking-[0.2em] text-white/70 hover:text-red-500 transition-colors hidden sm:inline"
          >
            Shop
          </Link>
          <Link
            to="/cart"
            className="inline-flex items-center gap-2 bg-white/10 hover:bg-red-600 border border-white/15 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-white transition-colors"
          >
            <ShoppingBag size={14} />
            <span>Cart ({totalCount})</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
