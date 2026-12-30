import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ShoppingBag, MessageSquare } from "lucide-react";
import { formatINR, resolveImageUrl } from "../../api/shopApi";
import { useLang } from "../../i18n/LanguageContext";

export default function ProductCard({
  product,
  onAddToCart,
  onInquire,
  showActions = true,
}) {
  const { t } = useLang();
  const primaryImage =
    product.images?.find((img) => img.is_primary)?.image_url ||
    product.images?.[0]?.image_url ||
    null;
  const imgSrc = resolveImageUrl(primaryImage);
  const available = Number(product.available_stock ?? 0);
  const isOutOfStock = available <= 0;
  const isLowStock = !isOutOfStock && product.stock_status === "low_stock";
  const hasDiscount = Number(product.discount_percent || 0) > 0;

  return (
    <article className="group flex flex-col bg-[#0a0a0a] border border-white/10 hover:border-red-600/50 rounded-2xl overflow-hidden transition-all duration-300">
      <Link
        to={`/shop/product/${product.slug}`}
        className="relative aspect-[4/4] w-full bg-[#111] overflow-hidden block"
      >
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white/25 text-xs uppercase tracking-[0.2em]">
            {t("No photo yet")}
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />

        {/* TOP BADGES */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
          <div className="flex flex-wrap gap-1.5">
            {product.is_featured && (
              <span className="bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">
                {t("Featured")}
              </span>
            )}
            {hasDiscount && (
              <span className="bg-white text-black text-xs font-bold px-2 py-1 rounded-full">
                -{product.discount_percent}%
              </span>
            )}
          </div>

          {isOutOfStock ? (
            <span className="bg-black/80 border border-white/20 text-white/75 text-xs px-2.5 py-1 rounded-full">
              {t("Out of stock")}
            </span>
          ) : isLowStock ? (
            <span className="bg-amber-500/90 text-black text-xs font-bold px-2.5 py-1 rounded-full">
              {t("Low stock")}
            </span>
          ) : null}
        </div>
      </Link>

      {/* BODY */}
      <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-white/60 mb-1.5">
            <span className="truncate">{product.brand || product.category?.name || "ManFlag"}</span>
            {!isOutOfStock && (
              <span className="text-emerald-400 shrink-0">{t("In stock")}</span>
            )}
          </div>

          <Link to={`/shop/product/${product.slug}`}>
            <h3 className="text-sm sm:text-base font-bold text-white leading-snug line-clamp-2 group-hover:text-red-500 transition-colors">
              {product.name}
            </h3>
          </Link>

          {product.short_description && (
            <p className="hidden sm:block text-sm text-white/65 mt-1.5 line-clamp-2 leading-relaxed">
              {product.short_description}
            </p>
          )}
        </div>

        <div className="space-y-3 pt-3 border-t border-white/10">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className="text-base sm:text-lg font-extrabold text-white">
              {product.has_variants && <span className="text-xs font-medium text-white/60">{t("From")} </span>}
              {formatINR(product.selling_price)}
            </span>
            {product.original_price &&
              Number(product.original_price) > Number(product.selling_price) && (
                <span className="text-xs text-white/40 line-through">
                  {formatINR(product.original_price)}
                </span>
              )}
          </div>

          {showActions ? (
            <div className="flex items-center gap-2">
              {!isOutOfStock && onAddToCart && !product.has_variants ? (
                <button
                  type="button"
                  onClick={() => onAddToCart(product)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-red-600 hover:bg-white hover:text-black text-white rounded-full px-3 min-h-11 text-sm font-bold transition-colors cursor-pointer"
                >
                  <ShoppingBag size={13} />
                  <span>{t("Add")}</span>
                </button>
              ) : (
                <Link
                  to={`/shop/product/${product.slug}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 bg-white/10 hover:bg-red-600 text-white rounded-full px-3 min-h-11 text-sm font-bold transition-colors"
                >
                  <span>{product.has_variants && !isOutOfStock ? t("Choose") : t("View")}</span>
                  <ArrowUpRight size={13} />
                </Link>
              )}

              {onInquire && (
                <button
                  type="button"
                  onClick={() => onInquire(product)}
                  title={t("Ask about this product")}
                  aria-label={t("Ask about {name}", { name: product.name })}
                  className="w-11 h-11 rounded-full border border-white/15 hover:border-red-600 hover:text-red-500 text-white/70 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <MessageSquare size={16} />
                </button>
              )}
            </div>
          ) : (
            <Link
              to={`/shop/product/${product.slug}`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-white/75 group-hover:text-red-500 transition-colors"
            >
              <span>{t("View Details")}</span>
              <ArrowUpRight size={14} className="group-hover:rotate-45 transition-transform" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
