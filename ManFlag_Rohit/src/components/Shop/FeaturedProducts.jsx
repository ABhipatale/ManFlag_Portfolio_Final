import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { fetchFeaturedProducts } from "../../api/shopApi";
import ProductCard from "./ProductCard";

export default function FeaturedProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    fetchFeaturedProducts(6)
      .then((res) => {
        if (!active) return;
        setProducts(Array.isArray(res?.data) ? res.data : []);
      })
      .catch(() => {
        if (!active) return;
        setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Hide gracefully if API fails or no featured products exist (never show dummy data)
  if (!loading && (failed || products.length === 0)) {
    return null;
  }

  return (
    <section
      id="featured-products"
      className="w-full bg-black text-white px-6 md:px-12 lg:px-16 py-24 lg:py-28 border-t border-white/10"
    >
      <div className="max-w-[1440px] mx-auto">
        {/* SECTION HEADER */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 mb-10 border-b border-white/10">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.28em] text-red-500 font-semibold mb-3">
              • MANFLAG STORE
            </p>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold uppercase font-[t2] leading-[0.95] tracking-tight">
              FUEL YOUR <span className="text-red-600">PERFORMANCE</span>
            </h2>
          </div>

          <p className="text-sm md:text-base text-white/60 max-w-sm md:text-right leading-relaxed">
            Explore our collection of fitness supplements, performance nutrition
            and gym essentials.
          </p>
        </div>

        {/* PRODUCTS GRID */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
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
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                showActions={false}
              />
            ))}
          </div>
        )}

        {/* VIEW ALL CTA */}
        <div className="mt-12 flex justify-center">
          <Link
            to="/shop"
            className="inline-flex items-center gap-3 bg-white text-black hover:bg-red-600 hover:text-white rounded-full px-8 py-4 text-xs font-bold uppercase tracking-[0.22em] transition-colors duration-300 group"
          >
            <span>EXPLORE ALL PRODUCTS</span>
            <ArrowUpRight
              size={16}
              className="group-hover:rotate-45 transition-transform duration-300"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
