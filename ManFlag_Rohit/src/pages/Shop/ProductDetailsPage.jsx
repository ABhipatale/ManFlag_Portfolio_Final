import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ShoppingBag,
  MessageSquare,
  MapPin,
  Minus,
  Plus,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import ProductCard from "../../components/Shop/ProductCard";
import InquiryModal from "../../components/Shop/InquiryModal";
import { ShopLayout } from "../../components/Shop/shopUi";
import { fetchProductDetail, formatINR, resolveImageUrl } from "../../api/shopApi";
import { useCart } from "../../context/CartContext";
import { useShopPage, useShopSettings } from "../../hooks/useShopPage";
import { whatsappLink } from "../../lib/orders";
import { useLang } from "../../i18n/LanguageContext";

const MAX_PER_ORDER = 50;

/** Product details for search engines. Built only from what the owner entered. */
const structuredData = (product) => {
  const options = product.has_variants ? product.active_variants : [product];
  const prices = options.map((o) => Number(o.selling_price));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand } } : {}),
    ...(product.short_description || product.description ? { description: product.short_description || product.description } : {}),
    ...(product.images?.length ? { image: product.images.map((i) => resolveImageUrl(i.image_url)) } : {}),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "INR",
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      offerCount: options.length,
      availability: `https://schema.org/${product.available_stock > 0 ? "InStock" : "OutOfStock"}`,
    },
  };
};

export default function ProductDetailsPage() {
  const { slug } = useParams();
  // A new product starts fresh: first photo, first option in stock, quantity 1
  return <ProductDetails key={slug} slug={slug} />;
}

function ProductDetails({ slug }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const { addItem, items } = useCart();
  const settings = useShopSettings();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [buttonsVisible, setButtonsVisible] = useState(true);
  const buttonsRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetchProductDetail(slug)
      .then((res) => {
        if (!active) return;
        setProduct(res.data);
        setRelated(res.related || []);
        if (res.data.has_variants) {
          setSelectedVariant(res.data.active_variants.find((v) => v.available_stock > 0) || res.data.active_variants[0] || null);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message?.startsWith("Unable to connect") ? err.message : "This product is not available right now.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useShopPage({
    title: product ? `${product.name} | ManFlag Fitness Store` : "ManFlag Fitness Store",
    description: product ? product.short_description || product.description || `${product.name}. Order online and collect at ManFlag Fitness.` : undefined,
    structuredData: product && (!product.has_variants || product.active_variants.length > 0) ? structuredData(product) : undefined,
  });

  // On phones a small bar keeps "Add to cart" reachable once the main buttons are scrolled away
  useEffect(() => {
    if (!product || !buttonsRef.current) return;
    const observer = new IntersectionObserver(([entry]) => setButtonsVisible(entry.isIntersecting));
    observer.observe(buttonsRef.current);
    return () => observer.disconnect();
  }, [product]);

  const images = product?.images || [];
  const activeImg = resolveImageUrl(images[selectedImage]?.image_url);

  const unitPrice = selectedVariant
    ? Number(selectedVariant.selling_price)
    : Number(product?.selling_price || 0);
  const originalPrice = selectedVariant
    ? selectedVariant.original_price
    : product?.original_price;
  const availableStock = selectedVariant
    ? Number(selectedVariant.available_stock)
    : Number(product?.available_stock || 0);
  const isOutOfStock = availableStock <= 0;
  const isLow = (selectedVariant || product)?.stock_status === "low_stock";
  const maxQuantity = Math.min(MAX_PER_ORDER, availableStock);
  const inCart = items.find((i) => i.product_id === product?.id && i.product_variant_id === (selectedVariant?.id ?? null))?.quantity || 0;

  const handleAddToCart = () => {
    if (!product || isOutOfStock) return;
    addItem(product, selectedVariant, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 2400);
  };

  const handleOrderNow = () => {
    if (!product || isOutOfStock) return;
    if (inCart < quantity) addItem(product, selectedVariant, quantity - inCart); // already added: don't double it
    navigate("/checkout");
  };

  return (
    <ShopLayout backTo="/shop" backLabel="Back to Shop" className="max-w-[1440px] mx-auto px-4 sm:px-8 md:px-12 lg:px-16 py-6 sm:py-12 lg:py-16">
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 animate-pulse">
            <div className="lg:col-span-6 aspect-square bg-white/5 rounded-3xl" />
            <div className="lg:col-span-6 space-y-5">
              <div className="h-4 w-32 bg-white/10 rounded" />
              <div className="h-10 w-3/4 bg-white/10 rounded" />
              <div className="h-8 w-40 bg-white/10 rounded" />
              <div className="h-28 w-full bg-white/10 rounded" />
            </div>
          </div>
        ) : error || !product ? (
          <div className="text-center py-24 border border-white/10 rounded-3xl bg-[#080808]">
            <AlertCircle size={40} className="text-red-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold">{t(error || "Product not found")}</h1>
            <Link
              to="/shop"
              className="mt-6 inline-block bg-red-600 text-white rounded-full px-7 py-3 text-sm font-bold"
            >
              {t("Browse Products")}
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
              {/* LEFT: IMAGES */}
              <div className="lg:col-span-6 space-y-4">
                <div className="aspect-square w-full rounded-3xl overflow-hidden border border-white/12 bg-[#0c0c0c]">
                  {activeImg ? (
                    <img
                      src={activeImg}
                      alt={images[selectedImage]?.alt_text || product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/30 text-sm uppercase tracking-[0.2em]">
                      {t("No photo yet")}
                    </div>
                  )}
                </div>

                {images.length > 1 && (
                  <div className="flex gap-3 overflow-x-auto pb-1">
                    {images.map((img, i) => (
                      <button
                        key={img.id}
                        type="button"
                        aria-label={t("Show photo {n}", { n: i + 1 })}
                        aria-pressed={i === selectedImage}
                        onClick={() => setSelectedImage(i)}
                        className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-colors cursor-pointer ${
                          i === selectedImage
                            ? "border-red-600"
                            : "border-white/10 opacity-65 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={resolveImageUrl(img.image_url)}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* RIGHT: DETAILS */}
              <div className="lg:col-span-6 flex flex-col gap-6">
                <div>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-white/65 mb-3">
                    {product.category && (
                      <Link
                        to={`/shop/category/${product.category.slug}`}
                        className="text-red-500 hover:underline"
                      >
                        {product.category.name}
                      </Link>
                    )}
                    {product.brand && <span>· {product.brand}</span>}
                    <span>· SKU: {selectedVariant?.sku || product.sku}</span>
                  </div>

                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.08]">
                    {product.name}
                  </h1>

                  {product.short_description && (
                    <p className="text-sm sm:text-base text-white/65 mt-3 leading-relaxed">
                      {product.short_description}
                    </p>
                  )}
                </div>

                {/* PRICE */}
                <div className="flex items-baseline gap-3 pb-6 border-b border-white/10">
                  <span className="text-3xl sm:text-4xl font-extrabold text-white">
                    {formatINR(unitPrice)}
                  </span>
                  {originalPrice && Number(originalPrice) > unitPrice && (
                    <>
                      <span className="text-lg text-white/40 line-through">
                        {formatINR(originalPrice)}
                      </span>
                      <span className="text-xs font-bold bg-red-600/20 text-red-400 border border-red-600/40 px-2.5 py-1 rounded-full">
                        {Math.round(((Number(originalPrice) - unitPrice) / Number(originalPrice)) * 100)}{t("% off")}
                      </span>
                    </>
                  )}
                </div>

                {/* STOCK STATUS */}
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {isOutOfStock ? (
                    <span className="text-red-400">{t("Out of stock")}</span>
                  ) : isLow ? (
                    <span className="text-amber-400">{t("Only {n} left", { n: availableStock })}</span>
                  ) : (
                    <span className="text-emerald-400 inline-flex items-center gap-1.5">
                      <CheckCircle2 size={16} /> {t("In stock")}
                    </span>
                  )}
                </div>

                {/* VARIANTS */}
                {product.has_variants && product.active_variants?.length > 0 && (
                  <div>
                    <p className="text-sm text-white/70 mb-3">{t("Choose an option")}</p>
                    <div className="flex flex-wrap gap-2.5">
                      {product.active_variants.map((v) => {
                        const active = selectedVariant?.id === v.id;
                        const disabled = Number(v.available_stock) <= 0;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => {
                              setSelectedVariant(v);
                              setQuantity(1);
                            }}
                            className={`px-4 min-h-12 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                              active
                                ? "bg-red-600 border-red-600 text-white"
                                : disabled
                                ? "border-white/10 text-white/35 line-through"
                                : "border-white/20 text-white/80 hover:border-red-600"
                            }`}
                          >
                            {v.label} · {formatINR(v.selling_price)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* QUANTITY & ACTIONS */}
                <div className="space-y-4 pt-2">
                  {!isOutOfStock && (
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-white/70">{t("Quantity")}</span>
                      <div className="inline-flex items-center border border-white/20 rounded-full overflow-hidden">
                        <button
                          type="button"
                          aria-label={t("One less")}
                          disabled={quantity <= 1}
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          className="disabled:opacity-30 w-12 h-12 flex items-center justify-center hover:bg-white/10 cursor-pointer"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-12 text-center text-sm font-bold">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={t("One more")}
                          disabled={quantity >= maxQuantity}
                          onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                          className="disabled:opacity-30 w-12 h-12 flex items-center justify-center hover:bg-white/10 cursor-pointer"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  )}

                  <div ref={buttonsRef} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={handleAddToCart}
                      className="inline-flex items-center justify-center gap-2 bg-white text-black hover:bg-red-600 hover:text-white rounded-full py-4 text-sm font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ShoppingBag size={15} />
                      <span>{added ? t("Added to cart") : t("Add to cart")}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={handleOrderNow}
                      className="inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white rounded-full py-4 text-sm font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <span>{t("Order Now (Pickup)")}</span>
                    </button>
                  </div>

                  <p role="status" className="text-sm text-white/70 text-center empty:hidden">
                    {inCart > 0 && <>{t("{n} in your cart.", { n: inCart })} <Link to="/cart" className="text-white font-semibold underline underline-offset-4">{t("View cart")}</Link></>}
                  </p>

                  {settings?.contact_number && (
                    <a
                      href={whatsappLink(settings.contact_number, t("Hi ManFlag Fitness, I want to ask about {name}.", { name: `${product.name}${selectedVariant ? ` (${selectedVariant.label})` : ""}` }))}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 border border-white/20 hover:border-emerald-500 hover:text-emerald-400 text-white/80 rounded-full py-3.5 text-sm font-bold transition-colors"
                    >
                      {t("Ask on WhatsApp")}
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setInquiryOpen(true)}
                    className="w-full inline-flex items-center justify-center gap-2 border border-white/20 hover:border-red-600 hover:text-red-500 text-white/80 rounded-full py-3.5 text-sm font-bold transition-colors cursor-pointer"
                  >
                    <MessageSquare size={14} />
                    <span>{t("Send a question")}</span>
                  </button>
                </div>

                {/* PICKUP INFO */}
                <div className="rounded-2xl border border-white/10 bg-[#080808] p-5 flex items-start gap-3 text-sm text-white/70">
                  <MapPin size={18} className="text-red-500 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-white">
                      {t("Collect and pay at the gym")}
                    </p>
                    <p>
                      {settings?.pickup_instructions ||
                        t("Place your order online and collect directly from ManFlag Fitness.")}
                    </p>
                    {settings?.shop_address && (
                      <p className="text-white/60">{settings.shop_address}</p>
                    )}
                  </div>
                </div>

                {/* SUPPLEMENT / PRODUCT SPECS */}
                {(product.weight ||
                  product.serving_size ||
                  product.product_type ||
                  product.manufacturer ||
                  product.expiry_date ||
                  (product.specifications &&
                    Object.keys(product.specifications).length > 0)) && (
                  <div className="pt-4 border-t border-white/10">
                    <h2 className="title text-xl text-white mb-4">
                      {t("Details")}
                    </h2>
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                      {product.weight && (
                        <>
                          <dt className="text-white/60">{t("Weight")}</dt>
                          <dd className="text-white/90">{product.weight}</dd>
                        </>
                      )}
                      {product.serving_size && (
                        <>
                          <dt className="text-white/60">{t("Serving Size")}</dt>
                          <dd className="text-white/90">{product.serving_size}</dd>
                        </>
                      )}
                      {product.product_type && (
                        <>
                          <dt className="text-white/60">{t("Type")}</dt>
                          <dd className="text-white/90">{product.product_type}</dd>
                        </>
                      )}
                      {product.manufacturer && (
                        <>
                          <dt className="text-white/60">{t("Manufacturer")}</dt>
                          <dd className="text-white/90">{product.manufacturer}</dd>
                        </>
                      )}
                      {product.expiry_date && (
                        <>
                          <dt className="text-white/60">{t("Expiry Date")}</dt>
                          <dd className="text-white/90">{new Date(product.expiry_date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</dd>
                        </>
                      )}
                      {product.specifications &&
                        typeof product.specifications === "object" &&
                        Object.entries(product.specifications).map(([k, v]) => (
                          <React.Fragment key={k}>
                            <dt className="text-white/60">{k}</dt>
                            <dd className="text-white/90">{String(v)}</dd>
                          </React.Fragment>
                        ))}
                    </dl>
                  </div>
                )}

                {product.description && (
                  <div className="pt-4 border-t border-white/10">
                    <h2 className="title text-xl text-white mb-3">
                      {t("Description")}
                    </h2>
                    <p className="text-sm text-white/70 leading-relaxed whitespace-pre-line">
                      {product.description}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* RELATED PRODUCTS */}
            {related.length > 0 && (
              <section className="mt-20 pt-14 border-t border-white/10">
                <h2 className="text-2xl sm:text-3xl display mb-8">
                  {t("More in")} <span className="text-red-600">{product.category?.name}</span>
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                  {related.map((p) => (
                    <ProductCard key={p.id} product={p} showActions={false} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      {product && !isOutOfStock && !buttonsVisible && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0d0d0d] border-t border-white/15 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="font-extrabold tabular-nums">{formatINR(unitPrice * quantity)}</p>
            <p className="text-xs text-white/60 truncate">{selectedVariant?.label || product.name}</p>
          </div>
          <button type="button" onClick={handleAddToCart} className="min-h-12 px-6 rounded-full bg-red-600 text-white text-sm font-bold cursor-pointer">
            {added ? t("Added") : t("Add to cart")}
          </button>
        </div>
      )}

      {inquiryOpen && <InquiryModal product={product} variant={selectedVariant} onClose={() => setInquiryOpen(false)} />}
    </ShopLayout>
  );
}
