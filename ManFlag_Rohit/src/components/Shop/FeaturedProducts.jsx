import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { fetchFeaturedProducts, fetchProducts } from "../../api/shopApi";
import ProductCard from "./ProductCard";
import { useLang } from "../../i18n/LanguageContext";
import { gymWhatsapp } from "../../lib/site";
import { btnLine, btnRed } from "../Site/buttons";

const SHOWN = 4;

/** The products marked as featured. When none are marked, the newest ones. */
const loadProducts = async () => {
  const featured = await fetchFeaturedProducts(SHOWN);
  if (featured?.data?.length) return featured.data;
  const newest = await fetchProducts({ per_page: SHOWN });
  const list = newest?.data?.data ?? newest?.data;
  return Array.isArray(list) ? list.slice(0, SHOWN) : [];
};

export default function FeaturedProducts() {
  const { t } = useLang();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    loadProducts()
      .then((list) => active && setProducts(list))
      .catch(() => active && setFailed(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      id="featured-products"
      className="w-full bg-black text-white px-5 sm:px-8 lg:px-12 py-24 lg:py-28 border-t border-white/10"
    >
      <div className="max-w-[1560px] mx-auto">
        {/* SECTION HEADER */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 mb-10 border-b border-white/10">
          <div>
            <h2 className="display text-[clamp(2.6rem,6.6vw,6.5rem)]">
              {t("Fuel your")} <span className="text-red-600">{t("performance")}</span>
            </h2>
          </div>

          <p className="text-sm md:text-base text-white/60 max-w-sm md:text-right leading-relaxed">
            {t("Explore our collection of fitness supplements, performance nutrition and gym essentials.")}
          </p>
        </div>

        {/* PRODUCTS GRID */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="rounded-2xl border border-white/10 bg-[#0a0a0a] overflow-hidden animate-pulse"
              >
                <div className="aspect-square bg-white/5" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-1/3 bg-white/10 rounded" />
                  <div className="h-4 w-4/5 bg-white/10 rounded" />
                  <div className="h-5 w-1/2 bg-white/10 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <p role="status" className="title text-xl md:text-2xl text-white/80">
            {t(failed ? "Products could not be loaded" : "New products are coming soon")}
          </p>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                showActions={false}
              />
            ))}
          </div>
        )}

        <div className="mt-12 flex flex-wrap gap-3">
          <Link to="/shop" className={btnRed}>
            {t("See all products")} <ArrowUpRight size={18} className="transition-transform duration-300 group-hover:rotate-45" />
          </Link>
          <a href={gymWhatsapp(t("Hi ManFlag Fitness, I want to ask about a product."))} target="_blank" rel="noreferrer" className={btnLine}>
            <MessageCircle size={18} /> {t("Ask on WhatsApp")}
          </a>
        </div>
      </div>
    </section>
  );
}
