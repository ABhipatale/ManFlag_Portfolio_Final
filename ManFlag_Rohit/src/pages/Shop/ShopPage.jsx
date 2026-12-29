import React, { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, MapPin, Clock, Phone } from "lucide-react";
import Navone from "../../components/Home/Nav/Navone";
import Footer from "../../components/Home/Footer";
import ShopHeaderBar from "../../components/Shop/ShopHeaderBar";
import ProductCard from "../../components/Shop/ProductCard";
import InquiryModal from "../../components/Shop/InquiryModal";
import {
  fetchCategories,
  fetchProducts,
  fetchShopSettings,
  resolveImageUrl,
} from "../../api/shopApi";
import { useCart } from "../../context/CartContext";

export default function ShopPage() {
  const { slug: categorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { addItem } = useCart();

  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState(null);
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");
  const [inquiryProduct, setInquiryProduct] = useState(null);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    document.title = categorySlug
      ? `Shop — ${categorySlug.replace(/-/g, " ")} | ManFlag Fitness`
      : "Shop Supplements & Gear | ManFlag Fitness";
  }, [categorySlug]);

  useEffect(() => {
    fetchCategories()
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
    fetchShopSettings()
      .then((res) => setSettings(res.data || null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setPage(1);
  }, [categorySlug, sort, inStockOnly, featuredOnly]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = {
      page,
      per_page: 12,
      sort,
    };
    if (categorySlug) params.category = categorySlug;
    if (search.trim()) params.search = search.trim();
    if (minPrice) params.min_price = minPrice;
    if (maxPrice) params.max_price = maxPrice;
    if (inStockOnly) params.in_stock = 1;
    if (featuredOnly) params.featured = 1;

    const timer = setTimeout(() => {
      fetchProducts(params)
        .then((res) => {
          if (!active) return;
          setProducts(res.data?.data || []);
          setMeta({
            current_page: res.data?.current_page || 1,
            last_page: res.data?.last_page || 1,
            total: res.data?.total || 0,
          });
        })
        .catch(() => {
          if (!active) return;
          setProducts([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [categorySlug, search, sort, minPrice, maxPrice, inStockOnly, featuredOnly, page]);

  const handleAddToCart = (product) => {
    const ok = addItem(product, null, 1);
    if (ok) {
      setToast(`${product.name} added to cart`);
      setTimeout(() => setToast(""), 2400);
    }
  };

  const activeCategory = categories.find((c) => c.slug === categorySlug);

  return (
    <div className="min-h-screen bg-black text-white">
      <Navone />
      <ShopHeaderBar backTo={categorySlug ? "/shop" : "/"} backLabel={categorySlug ? "All Products" : "Back to Home"} />

      {/* TOAST */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[110] bg-red-600 text-white text-xs font-bold uppercase tracking-[0.16em] px-5 py-3 rounded-full shadow-2xl">
          {toast}
        </div>
      )}

      <main className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-12 lg:px-16 py-12 lg:py-16">
        {/* SHOP HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-white/10">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.28em] text-red-500 font-semibold mb-3">
              • MANFLAG STORE · LOCAL PICKUP
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold uppercase font-[t2] leading-[0.95] tracking-tight">
              {activeCategory ? activeCategory.name : <>FUEL YOUR <span className="text-red-600">PERFORMANCE</span></>}
            </h1>
            <p className="text-sm sm:text-base text-white/60 mt-4 max-w-2xl leading-relaxed">
              {activeCategory?.description ||
                "Explore our collection of fitness supplements, performance nutrition and gym essentials. Order online and collect directly from ManFlag Fitness."}
            </p>
          </div>

          <div className="w-full lg:w-[340px] relative">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setSearchParams((prev) => {
                  const next = new URLSearchParams(prev);
                  if (e.target.value) next.set("search", e.target.value);
                  else next.delete("search");
                  return next;
                });
              }}
              placeholder="Search products, brands..."
              className="w-full bg-[#0b0b0b] border border-white/15 focus:border-red-600 rounded-full pl-11 pr-4 py-3 text-sm outline-none transition-colors"
            />
          </div>
        </div>

        {/* CATEGORY PILLS & CARDS */}
        {categories.length > 0 && (
          <div className="py-8 border-b border-white/10">
            <div className="flex gap-2.5 overflow-x-auto pb-2">
              <Link
                to="/shop"
                className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-[0.16em] border transition-colors ${
                  !categorySlug
                    ? "bg-red-600 border-red-600 text-white"
                    : "border-white/15 text-white/65 hover:border-white/40 hover:text-white"
                }`}
              >
                All Products
              </Link>
              {categories.map((cat) => {
                const active = cat.slug === categorySlug;
                const img = resolveImageUrl(cat.image_url);
                return (
                  <Link
                    key={cat.id}
                    to={`/shop/category/${cat.slug}`}
                    className={`shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-[0.16em] border transition-colors ${
                      active
                        ? "bg-red-600 border-red-600 text-white"
                        : "border-white/15 text-white/65 hover:border-white/40 hover:text-white"
                    }`}
                  >
                    {img && (
                      <img src={img} alt="" className="w-4 h-4 rounded-full object-cover" />
                    )}
                    <span>{cat.name}</span>
                    <span className="text-[10px] opacity-60">({cat.products_count ?? 0})</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* FILTER & SORT TOOLBAR */}
        <div className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-white/50 font-mono uppercase tracking-[0.16em]">
              <SlidersHorizontal size={13} />
              Filters:
            </span>

            <input
              type="number"
              min="0"
              placeholder="Min ₹"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              className="w-24 bg-[#0b0b0b] border border-white/15 focus:border-red-600 rounded-lg px-3 py-1.5 text-xs outline-none"
            />
            <input
              type="number"
              min="0"
              placeholder="Max ₹"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-24 bg-[#0b0b0b] border border-white/15 focus:border-red-600 rounded-lg px-3 py-1.5 text-xs outline-none"
            />

            <label className="inline-flex items-center gap-2 text-white/75 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="accent-red-600"
              />
              In Stock
            </label>

            <label className="inline-flex items-center gap-2 text-white/75 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={featuredOnly}
                onChange={(e) => setFeaturedOnly(e.target.checked)}
                className="accent-red-600"
              />
              Featured
            </label>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-white/45">
              {meta.total} product{meta.total === 1 ? "" : "s"}
            </span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="bg-[#0b0b0b] border border-white/15 focus:border-red-600 rounded-full px-4 py-2 text-xs outline-none cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="featured">Featured First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* PRODUCT GRID */}
        <div className="py-10">
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {[...Array(8)].map((_, i) => (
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
            <div className="text-center py-20 border border-white/10 rounded-3xl bg-[#080808]">
              <p className="text-lg font-bold text-white">No products found</p>
              <p className="text-sm text-white/50 mt-2">
                Try adjusting your search or filters, or check back soon for new arrivals.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={handleAddToCart}
                  onInquire={setInquiryProduct}
                />
              ))}
            </div>
          )}

          {/* PAGINATION */}
          {meta.last_page > 1 && (
            <div className="mt-12 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-5 py-2.5 rounded-full border border-white/15 text-xs uppercase tracking-[0.18em] disabled:opacity-35 hover:border-red-600 cursor-pointer"
              >
                Prev
              </button>
              <span className="text-xs font-mono text-white/60">
                Page {meta.current_page} of {meta.last_page}
              </span>
              <button
                type="button"
                disabled={page >= meta.last_page}
                onClick={() => setPage((p) => p + 1)}
                className="px-5 py-2.5 rounded-full border border-white/15 text-xs uppercase tracking-[0.18em] disabled:opacity-35 hover:border-red-600 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </div>

        {/* PICKUP INFO BAR */}
        {settings && (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 rounded-3xl border border-white/10 bg-[#080808] p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <MapPin size={18} className="text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/45 mb-1">
                  Pickup Location
                </p>
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                  {settings.shop_address || "ManFlag Fitness Gym"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock size={18} className="text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/45 mb-1">
                  Opening Hours
                </p>
                <p className="text-xs sm:text-sm text-white/80">
                  {settings.opening_hours || "Contact gym for hours"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Phone size={18} className="text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/45 mb-1">
                  Contact &amp; Support
                </p>
                <p className="text-xs sm:text-sm text-white/80">
                  {settings.contact_number}
                  {settings.secondary_contact_number ? ` · ${settings.secondary_contact_number}` : ""}
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      <InquiryModal
        product={inquiryProduct}
        onClose={() => setInquiryProduct(null)}
      />

      <Footer />
    </div>
  );
}
