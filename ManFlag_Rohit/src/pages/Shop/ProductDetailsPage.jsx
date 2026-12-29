import React, { useEffect, useState } from "react";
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
import Navone from "../../components/Home/Nav/Navone";
import Footer from "../../components/Home/Footer";
import ShopHeaderBar from "../../components/Shop/ShopHeaderBar";
import ProductCard from "../../components/Shop/ProductCard";
import InquiryModal from "../../components/Shop/InquiryModal";
import {
  fetchProductDetail,
  fetchShopSettings,
  formatINR,
  resolveImageUrl,
} from "../../api/shopApi";
import { useCart } from "../../context/CartContext";

export default function ProductDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [addedToast, setAddedToast] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setSelectedImage(0);
    setQuantity(1);

    fetchProductDetail(slug)
      .then((res) => {
        if (!active) return;
        const prod = res.data;
        setProduct(prod);
        setRelated(res.related || []);
        document.title = `${prod.name} | ManFlag Fitness Store`;

        if (prod.has_variants && prod.active_variants?.length > 0) {
          const inStockVar =
            prod.active_variants.find((v) => v.available_stock > 0) ||
            prod.active_variants[0];
          setSelectedVariant(inStockVar);
        } else {
          setSelectedVariant(null);
        }
      })
      .catch(() => {
        if (!active) return;
        setError("Product not found or currently unavailable.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    fetchShopSettings()
      .then((res) => active && setSettings(res.data))
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [slug]);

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

  const handleAddToCart = () => {
    if (!product || isOutOfStock) return;
    addItem(product, selectedVariant, quantity);
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2400);
  };

  const handleOrderNow = () => {
    if (!product || isOutOfStock) return;
    addItem(product, selectedVariant, quantity);
    navigate("/checkout");
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <Navone />
      <ShopHeaderBar backTo="/shop" backLabel="Back to Shop" />

      <main className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-12 lg:px-16 py-12 lg:py-16">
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
            <h1 className="text-2xl font-bold">{error || "Product not found"}</h1>
            <Link
              to="/shop"
              className="mt-6 inline-block bg-red-600 text-white rounded-full px-7 py-3 text-xs font-bold uppercase tracking-[0.2em]"
            >
              Browse All Products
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
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/30 text-sm uppercase tracking-[0.2em]">
                      No Image Available
                    </div>
                  )}
                </div>

                {images.length > 1 && (
                  <div className="flex gap-3 overflow-x-auto pb-1">
                    {images.map((img, i) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setSelectedImage(i)}
                        className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition-colors cursor-pointer ${
                          i === selectedImage
                            ? "border-red-600"
                            : "border-white/10 opacity-65 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={resolveImageUrl(img.image_url)}
                          alt={img.alt_text || product.name}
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
                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono uppercase tracking-[0.22em] text-white/50 mb-3">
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
                      <span className="text-xs font-mono font-bold uppercase tracking-wider bg-red-600/20 text-red-400 border border-red-600/40 px-2.5 py-1 rounded-full">
                        {Math.round(((Number(originalPrice) - unitPrice) / Number(originalPrice)) * 100)}% OFF
                      </span>
                    </>
                  )}
                </div>

                {/* STOCK STATUS */}
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em]">
                  {isOutOfStock ? (
                    <span className="text-red-400">● Currently Out of Stock</span>
                  ) : availableStock <= (selectedVariant?.low_stock_threshold ?? product.low_stock_threshold) ? (
                    <span className="text-amber-400">● Low Stock — Only {availableStock} left</span>
                  ) : (
                    <span className="text-emerald-400 inline-flex items-center gap-1.5">
                      <CheckCircle2 size={14} /> In Stock ({availableStock} available)
                    </span>
                  )}
                </div>

                {/* VARIANTS */}
                {product.has_variants && product.active_variants?.length > 0 && (
                  <div>
                    <p className="text-[10px] font-mono uppercase tracking-[0.24em] text-white/50 mb-3">
                      Select Variant / Option
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {product.active_variants.map((v) => {
                        const active = selectedVariant?.id === v.id;
                        const disabled = Number(v.available_stock) <= 0;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setSelectedVariant(v);
                              setQuantity(1);
                            }}
                            className={`px-4 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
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
                      <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-white/50">
                        Qty
                      </span>
                      <div className="inline-flex items-center border border-white/20 rounded-full overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          className="w-10 h-10 flex items-center justify-center hover:bg-white/10 cursor-pointer"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-12 text-center text-sm font-bold">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setQuantity((q) => Math.min(availableStock, q + 1))
                          }
                          className="w-10 h-10 flex items-center justify-center hover:bg-white/10 cursor-pointer"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={handleAddToCart}
                      className="inline-flex items-center justify-center gap-2 bg-white text-black hover:bg-red-600 hover:text-white rounded-full py-4 text-xs font-bold uppercase tracking-[0.2em] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ShoppingBag size={15} />
                      <span>{addedToast ? "Added to Cart!" : "Add to Cart"}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={handleOrderNow}
                      className="inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white rounded-full py-4 text-xs font-bold uppercase tracking-[0.2em] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <span>Order Now (Pickup)</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setInquiryOpen(true)}
                    className="w-full inline-flex items-center justify-center gap-2 border border-white/20 hover:border-red-600 hover:text-red-500 text-white/80 rounded-full py-3.5 text-xs font-bold uppercase tracking-[0.2em] transition-colors cursor-pointer"
                  >
                    <MessageSquare size={14} />
                    <span>Inquire About This Product</span>
                  </button>
                </div>

                {/* PICKUP INFO */}
                <div className="rounded-2xl border border-white/10 bg-[#080808] p-5 flex items-start gap-3 text-xs text-white/70">
                  <MapPin size={18} className="text-red-500 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold text-white uppercase tracking-[0.14em]">
                      Local Pickup · Pay at Gym
                    </p>
                    <p>
                      {settings?.pickup_instructions ||
                        "Place your order online and collect directly from ManFlag Fitness."}
                    </p>
                    {settings?.shop_address && (
                      <p className="text-white/45">{settings.shop_address}</p>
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
                    <h2 className="text-xs font-mono uppercase tracking-[0.24em] text-red-500 font-semibold mb-4">
                      Specifications
                    </h2>
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
                      {product.weight && (
                        <>
                          <dt className="text-white/45">Weight</dt>
                          <dd className="text-white/90">{product.weight}</dd>
                        </>
                      )}
                      {product.serving_size && (
                        <>
                          <dt className="text-white/45">Serving Size</dt>
                          <dd className="text-white/90">{product.serving_size}</dd>
                        </>
                      )}
                      {product.product_type && (
                        <>
                          <dt className="text-white/45">Type</dt>
                          <dd className="text-white/90">{product.product_type}</dd>
                        </>
                      )}
                      {product.manufacturer && (
                        <>
                          <dt className="text-white/45">Manufacturer</dt>
                          <dd className="text-white/90">{product.manufacturer}</dd>
                        </>
                      )}
                      {product.expiry_date && (
                        <>
                          <dt className="text-white/45">Expiry Date</dt>
                          <dd className="text-white/90">{product.expiry_date}</dd>
                        </>
                      )}
                      {product.specifications &&
                        typeof product.specifications === "object" &&
                        Object.entries(product.specifications).map(([k, v]) => (
                          <React.Fragment key={k}>
                            <dt className="text-white/45">{k}</dt>
                            <dd className="text-white/90">{String(v)}</dd>
                          </React.Fragment>
                        ))}
                    </dl>
                  </div>
                )}

                {product.description && (
                  <div className="pt-4 border-t border-white/10">
                    <h2 className="text-xs font-mono uppercase tracking-[0.24em] text-red-500 font-semibold mb-3">
                      Description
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
                <h2 className="text-2xl sm:text-3xl font-extrabold uppercase font-[t2] mb-8">
                  More In <span className="text-red-600">{product.category?.name}</span>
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
      </main>

      <InquiryModal
        product={inquiryOpen ? product : null}
        variant={selectedVariant}
        onClose={() => setInquiryOpen(false)}
      />

      <Footer />
    </div>
  );
}
