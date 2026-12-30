import React, { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, MapPin, Clock, Phone } from "lucide-react";
import ProductCard from "../../components/Shop/ProductCard";
import InquiryModal from "../../components/Shop/InquiryModal";
import { linePill, redPill, ShopLayout, StoreClosed } from "../../components/Shop/shopUi";
import { fetchBrands, fetchCategories, fetchProducts, resolveImageUrl } from "../../api/shopApi";
import { useCart } from "../../context/CartContext";
import { useShopPage, useShopSettings } from "../../hooks/useShopPage";
import { useLang } from "../../i18n/LanguageContext";

const DEFAULT_TEXT =
  "Explore our collection of fitness supplements, performance nutrition and gym essentials. Order online and collect directly from ManFlag Fitness.";
const FILTERS = ["search", "brand", "min_price", "max_price", "in_stock", "featured"];
const control = "min-h-11 bg-[#0b0b0b] border border-white/15 focus:border-red-600 px-4 text-base sm:text-sm outline-none transition-colors";

/** Applies what is typed after a short pause, so each letter does not reload the products. */
function DelayedInput({ value, onCommit, ...props }) {
  const [text, setText] = useState(value);
  const commit = useRef(onCommit);
  const [sent, setSent] = useState(value);
  const [seen, setSeen] = useState(value);
  useEffect(() => {
    commit.current = onCommit;
  });
  // "Clear all" or the Back button changed the filter: show that. Our own change coming back is ignored,
  // so letters typed in the meantime are kept.
  if (value !== seen) {
    setSeen(value);
    if (value !== sent.trim()) {
      setSent(value);
      setText(value);
    }
  }
  useEffect(() => {
    if (text === value) return;
    const timer = setTimeout(() => {
      setSent(text);
      commit.current(text);
    }, 350);
    return () => clearTimeout(timer);
  }, [text, value]);
  return <input {...props} value={text} onChange={(e) => setText(e.target.value)} />;
}

function useProducts(params) {
  const [state, setState] = useState({ key: null, page: null, failed: false });
  const [version, setVersion] = useState(0);
  const query = JSON.stringify(params);
  const key = `${version}|${query}`;
  useEffect(() => {
    let live = true;
    fetchProducts(JSON.parse(query))
      .then((res) => live && setState({ key, page: res.data, failed: false }))
      .catch(() => live && setState({ key, page: null, failed: true }));
    return () => {
      live = false;
    };
  }, [key, query]);
  return { ...state, loading: state.key !== key, retry: () => setVersion((v) => v + 1) };
}

const Toggle = ({ label, checked, onChange }) => (
  <label className="inline-flex items-center gap-2.5 min-h-11 text-sm text-white/80 cursor-pointer select-none">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="w-5 h-5 accent-red-600" />
    {label}
  </label>
);

export default function ShopPage() {
  const { t } = useLang();
  const { slug: categorySlug } = useParams();
  // Filters live in the address, so Back returns to the same list and a filtered list can be shared
  const [searchParams, setSearchParams] = useSearchParams();
  const { addItem } = useCart();
  const settings = useShopSettings();

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [inquiryProduct, setInquiryProduct] = useState(null);
  const gridRef = useRef(null);

  useEffect(() => {
    fetchCategories().then((res) => setCategories(res.data || [])).catch(() => {});
    fetchBrands().then((res) => setBrands(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const get = (name) => searchParams.get(name) || "";
  const setFilter = (name, value) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(name, value);
      else next.delete(name);
      if (name !== "page") next.delete("page"); // a new filter always starts at page 1
      return next;
    }, { replace: name !== "page" });

  const sort = get("sort") || "newest";
  const page = Number(get("page")) || 1;
  const active = FILTERS.filter((name) => get(name));
  const { page: result, loading, failed, retry } = useProducts({
    ...Object.fromEntries(active.map((name) => [name, get(name)])),
    ...(categorySlug ? { category: categorySlug } : {}),
    page,
    per_page: 12,
    sort,
  });
  const products = result?.data || [];
  // An old link to page 5 of a list that now has 3 pages opens the first page
  const pastEnd = !loading && result && page > result.last_page;
  useEffect(() => {
    if (pastEnd) setSearchParams((prev) => { prev.delete("page"); return new URLSearchParams(prev); }, { replace: true });
  }, [pastEnd, setSearchParams]);
  const activeCategory = categories.find((c) => c.slug === categorySlug);
  const clearFilters = () => setSearchParams({}, { replace: true });

  useShopPage({
    title: activeCategory ? `${activeCategory.name} | ManFlag Fitness Store` : `${t("Shop Supplements & Gear")} | ManFlag Fitness`,
    description: activeCategory?.description || t(DEFAULT_TEXT),
  });

  const goToPage = (next) => {
    setFilter("page", next > 1 ? String(next) : "");
    gridRef.current?.scrollIntoView({ block: "start" });
  };

  const addToCart = (product) => {
    if (addItem(product, null, 1)) setToast(t("{name} added", { name: product.name }));
  };

  const pillClass = (on) =>
    `shrink-0 inline-flex items-center gap-2 min-h-11 px-4 rounded-full text-sm font-semibold border transition-colors ${
      on ? "bg-red-600 border-red-600 text-white" : "border-white/15 text-white/70 hover:border-white/40 hover:text-white"
    }`;

  return (
    <ShopLayout
      backTo={categorySlug ? "/shop" : "/"}
      backLabel={categorySlug ? "All Products" : "Back to Home"}
      className="max-w-[1440px] mx-auto px-4 sm:px-8 md:px-12 lg:px-16 py-10 lg:py-16"
    >
      <div role="status" aria-live="polite">
        {toast && (
          <div className="fixed bottom-5 inset-x-4 sm:left-auto sm:right-6 z-[110] flex items-center justify-between gap-5 bg-white text-black text-sm font-semibold pl-5 pr-2 py-2 rounded-2xl shadow-2xl">
            <span className="line-clamp-2">{toast}</span>
            <Link to="/cart" className="shrink-0 bg-red-600 text-white rounded-xl px-4 min-h-11 inline-flex items-center font-bold">{t("View cart")}</Link>
          </div>
        )}
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/10">
        <div>
          <h1 className="display text-[clamp(2.4rem,6.6vw,6.5rem)]">
            {activeCategory ? activeCategory.name : <>{t("Fuel your")} <span className="text-red-600">{t("performance")}</span></>}
          </h1>
          <p className="text-sm sm:text-base text-white/60 mt-4 max-w-2xl leading-relaxed">{activeCategory?.description || t(DEFAULT_TEXT)}</p>
        </div>
        <div className="w-full lg:w-[340px] relative">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/45" />
          <DelayedInput type="search" aria-label={t("Search products")} placeholder={t("Search products or brands")} value={get("search")} onCommit={(v) => setFilter("search", v.trim())} className={`${control} w-full rounded-full pl-11`} />
        </div>
      </div>

      {settings?.store_visible === false ? (
        <div className="py-10"><StoreClosed settings={settings} /></div>
      ) : (
        <>
          {categories.length > 0 && (
            <nav aria-label={t("Categories")} className="flex gap-2 overflow-x-auto py-5 -mx-4 px-4 sm:mx-0 sm:px-0 [scrollbar-width:none]">
              <Link to="/shop" className={pillClass(!categorySlug)}>{t("All")}</Link>
              {categories.filter((c) => c.products_count > 0 || c.slug === categorySlug).map((cat) => (
                <Link key={cat.id} to={`/shop/category/${cat.slug}`} aria-current={cat.slug === categorySlug ? "page" : undefined} className={pillClass(cat.slug === categorySlug)}>
                  {cat.image_url && <img src={resolveImageUrl(cat.image_url)} alt="" className="w-6 h-6 rounded-full object-cover -ml-1" />}
                  {cat.name}
                </Link>
              ))}
            </nav>
          )}

          <div className="py-4 border-y border-white/10 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <button type="button" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)} className="md:hidden inline-flex items-center gap-2 min-h-11 text-sm font-semibold cursor-pointer">
                <SlidersHorizontal size={16} /> {t("Filter")}{active.length > 0 ? ` (${active.length})` : ""}
              </button>
              <span className="hidden md:inline text-sm text-white/55">{result ? t(result.total === 1 ? "{n} product" : "{n} products", { n: result.total }) : ""}</span>
              <select aria-label={t("Sort products")} value={sort} onChange={(e) => setFilter("sort", e.target.value === "newest" ? "" : e.target.value)} className={`${control} rounded-full cursor-pointer`}>
                <option value="newest">{t("Newest first")}</option>
                <option value="featured">{t("Featured first")}</option>
                <option value="price_asc">{t("Price: low to high")}</option>
                <option value="price_desc">{t("Price: high to low")}</option>
              </select>
            </div>
            <div className={`${filtersOpen ? "flex" : "hidden"} md:flex flex-wrap items-center gap-x-5 gap-y-3`}>
              {brands.length > 1 && (
                <select aria-label={t("Brand")} value={get("brand")} onChange={(e) => setFilter("brand", e.target.value)} className={`${control} rounded-xl w-full sm:w-auto cursor-pointer`}>
                  <option value="">{t("All brands")}</option>
                  {brands.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              )}
              <div className="flex items-center gap-2">
                {[["min_price", "Min ₹"], ["max_price", "Max ₹"]].map(([name, label]) => (
                  <DelayedInput key={name} type="number" min="0" inputMode="numeric" aria-label={t(label)} placeholder={t(label)} value={get(name)} onCommit={(v) => setFilter(name, v)} className={`${control} rounded-xl w-28`} />
                ))}
              </div>
              <Toggle label={t("In stock")} checked={get("in_stock") === "1"} onChange={(on) => setFilter("in_stock", on ? "1" : "")} />
              <Toggle label={t("Featured")} checked={get("featured") === "1"} onChange={(on) => setFilter("featured", on ? "1" : "")} />
              {active.length > 0 && <button type="button" onClick={clearFilters} className="min-h-11 text-sm text-red-400 underline underline-offset-4 cursor-pointer">{t("Clear all")}</button>}
            </div>
          </div>

          <div ref={gridRef} className="py-8 scroll-mt-24">
            {!result && loading ? (
              <div aria-busy="true" aria-label={t("Loading products")} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="rounded-2xl border border-white/10 bg-[#0a0a0a] overflow-hidden animate-pulse">
                    <div className="aspect-square bg-white/5" />
                    <div className="p-5 space-y-3">
                      <div className="h-4 w-4/5 bg-white/10 rounded" />
                      <div className="h-5 w-1/2 bg-white/10 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : failed ? (
              <div className="text-center py-16 px-6 border border-white/10 rounded-3xl bg-[#080808] space-y-5">
                <p className="text-lg font-bold">{t("Products could not be loaded")}</p>
                <button type="button" onClick={retry} className={redPill}>{t("Try again")}</button>
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-16 px-6 border border-white/10 rounded-3xl bg-[#080808] space-y-5">
                <p className="text-lg font-bold">{active.length > 0 ? t("Nothing matches your search") : t("New products are coming soon")}</p>
                {active.length > 0 && <button type="button" onClick={clearFilters} className={redPill}>{t("Show all products")}</button>}
              </div>
            ) : (
              <div className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6 transition-opacity ${loading ? "opacity-50" : ""}`}>
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} onAddToCart={addToCart} onInquire={setInquiryProduct} />
                ))}
              </div>
            )}

            {result?.last_page > 1 && (
              <div className="mt-10 flex items-center justify-center gap-4">
                <button type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)} className={linePill}>{t("Prev")}</button>
                <span className="text-sm text-white/65 whitespace-nowrap">{result.current_page} / {result.last_page}</span>
                <button type="button" disabled={page >= result.last_page} onClick={() => goToPage(page + 1)} className={linePill}>{t("Next")}</button>
              </div>
            )}
          </div>
        </>
      )}

      {settings && (
        <dl className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-6 rounded-3xl border border-white/10 bg-[#080808] p-6 sm:p-8">
          {[
            [MapPin, "Pickup location", settings.shop_address],
            [Clock, "Opening hours", settings.opening_hours],
            [Phone, "Contact", [settings.contact_number, settings.secondary_contact_number].filter(Boolean).join(" · ")],
          ].filter(([, , value]) => value).map(([Icon, label, value]) => (
            <div key={label} className="flex items-start gap-3">
              <Icon size={18} className="text-red-500 shrink-0 mt-0.5" />
              <div>
                <dt className="text-xs text-white/50 mb-1">{t(label)}</dt>
                <dd className="text-sm text-white/85 leading-relaxed">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      )}

      {inquiryProduct && <InquiryModal product={inquiryProduct} onClose={() => setInquiryProduct(null)} />}
    </ShopLayout>
  );
}
