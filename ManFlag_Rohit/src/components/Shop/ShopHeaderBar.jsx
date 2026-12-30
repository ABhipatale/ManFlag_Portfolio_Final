import React from "react";
import { Link } from "react-router-dom";
import { ShoppingBag, ArrowLeft, PackageSearch } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useLang } from "../../i18n/LanguageContext";

export default function ShopHeaderBar({ backTo = "/", backLabel }) {
  const { t } = useLang();
  const { totalCount } = useCart();

  return (
    <div className="w-full border-b border-white/10 bg-[#050505]/90 backdrop-blur-xl pt-24 md:pt-28 pb-4 px-5 sm:px-8 md:px-12 lg:px-16">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
        <Link
          to={backTo}
          className="inline-flex items-center gap-2 min-h-11 text-sm font-semibold text-white/65 hover:text-white transition-colors"
        >
          <ArrowLeft size={14} />
          <span>{t(backLabel || "Back to Home")}</span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-5">
          <Link
            to="/shop"
            className="text-sm font-semibold text-white/70 hover:text-red-500 transition-colors hidden sm:inline"
          >
            {t("Shop")}
          </Link>
          <Link
            to="/track-order"
            aria-label={t("Track my order")}
            className="inline-flex items-center justify-center gap-2 min-w-11 min-h-11 text-sm font-semibold text-white/70 hover:text-red-500 transition-colors"
          >
            <PackageSearch size={18} className="sm:hidden" />
            <span className="hidden sm:inline">{t("Track order")}</span>
          </Link>
          <Link
            to="/cart"
            className="inline-flex items-center gap-2 min-h-11 bg-white/10 hover:bg-red-600 border border-white/15 rounded-full px-4 text-sm font-bold text-white transition-colors"
          >
            <ShoppingBag size={14} />
            <span className="whitespace-nowrap">{t("Cart")} ({totalCount})</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
