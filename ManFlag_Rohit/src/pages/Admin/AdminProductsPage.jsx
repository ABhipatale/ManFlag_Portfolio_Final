import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Plus,
  Pencil,
  Trash2,
  Star,
  X,
  Upload,
  Check,
  ExternalLink,
  Minus,
} from "lucide-react";
import {
  createProduct,
  deleteProduct,
  deleteProductImage,
  fetchAdminCategories,
  fetchAdminProducts,
  setPrimaryProductImage,
  updateProduct,
} from "../../api/adminApi";
import { formatINR, resolveImageUrl } from "../../api/shopApi";
import { triggerAdminRefresh } from "../../components/Admin/AdminLayout";

const makeSku = (name) => {
  const clean = (name || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 12);
  return clean ? `MF-${clean}` : "";
};

const emptyForm = {
  id: null,
  category_id: "",
  name: "",
  slug: "",
  sku: "",
  sku_manual: false,
  brand: "",
  short_description: "",
  description: "",
  selling_price: "",
  original_price: "",
  stock_quantity: "0",
  low_stock_threshold: "5",
  weight: "",
  serving_size: "",
  product_type: "",
  manufacturer: "",
  expiry_date: "",
  is_active: true,
  is_featured: false,
  display_order: "0",
  is_visible: true,
  has_variants: false,
  variants: [],
  existing_images: [],
};

export default function AdminProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [quickFilter, setQuickFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [newFiles, setNewFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  const load = () => {
    setLoading(true);
    const params = { search, category_id: categoryFilter, per_page: 100 };
    if (quickFilter === "hidden") params.status = "inactive";
    fetchAdminProducts(params)
      .then((res) => {
        let list = res.data?.data || [];
        if (quickFilter === "featured") list = list.filter((p) => p.is_featured);
        if (quickFilter === "low_stock")
          list = list.filter((p) => p.available_stock > 0 && p.stock_status === "low_stock");
        if (quickFilter === "out_of_stock")
          list = list.filter((p) => p.available_stock <= 0);
        setProducts(list);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAdminCategories().then((res) => setCategories(res.data || []));
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [search, categoryFilter, quickFilter]);

  useEffect(() => {
    if (searchParams.get("new") === "1" && categories.length > 0) {
      openCreate();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, categories]);

  useEffect(() => {
    const urls = newFiles.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [newFiles]);

  const openCreate = () => {
    setForm({ ...emptyForm, category_id: categories[0]?.id || "" });
    setNewFiles([]);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setForm({
      id: p.id,
      category_id: p.category_id,
      name: p.name || "",
      slug: p.slug || "",
      sku: p.sku || "",
      sku_manual: true,
      brand: p.brand || "",
      short_description: p.short_description || "",
      description: p.description || "",
      selling_price: p.selling_price ?? "",
      original_price: p.original_price ?? "",
      stock_quantity: p.stock_quantity ?? 0,
      low_stock_threshold: p.low_stock_threshold ?? 5,
      weight: p.weight || "",
      serving_size: p.serving_size || "",
      product_type: p.product_type || "",
      manufacturer: p.manufacturer || "",
      expiry_date: p.expiry_date || "",
      is_active: Boolean(p.is_active),
      is_featured: Boolean(p.is_featured),
      display_order: p.display_order ?? 0,
      is_visible: Boolean(p.is_visible),
      has_variants: Boolean(p.has_variants),
      variants: (p.variants || []).map((v) => ({
        id: v.id,
        sku: v.sku,
        label: v.label,
        flavour: v.flavour || "",
        size: v.size || "",
        weight: v.weight || "",
        selling_price: v.selling_price,
        original_price: v.original_price || "",
        stock_quantity: v.stock_quantity,
        low_stock_threshold: v.low_stock_threshold,
      })),
      existing_images: p.images || [],
    });
    setNewFiles([]);
    setError("");
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const fd = new FormData();
      [
        "category_id", "name", "slug", "sku", "brand", "short_description",
        "description", "selling_price", "original_price", "stock_quantity",
        "low_stock_threshold", "weight", "serving_size", "product_type",
        "manufacturer", "expiry_date", "display_order",
      ].forEach((k) => {
        if (form[k] !== "" && form[k] !== null && form[k] !== undefined) {
          fd.append(k, form[k]);
        }
      });
      fd.append("is_active", form.is_active ? "1" : "0");
      fd.append("is_featured", form.is_featured ? "1" : "0");
      fd.append("is_visible", form.is_visible ? "1" : "0");
      fd.append("has_variants", form.has_variants ? "1" : "0");
      if (form.has_variants) {
        fd.append("variants", JSON.stringify(form.variants));
      }
      newFiles.forEach((file) => fd.append("images[]", file));

      if (form.id) {
        await updateProduct(form.id, fd);
        notify("Product updated.");
      } else {
        await createProduct(fd);
        notify("Product added to store.");
      }
      setModalOpen(false);
      load();
      triggerAdminRefresh();
    } catch (err) {
      const first = err?.errors ? Object.values(err.errors).flat()[0] : null;
      setError(first || err?.message || "Failed to save product.");
    } finally {
      setSaving(false);
    }
  };

  const quickToggle = async (p, field) => {
    try {
      await updateProduct(p.id, { [field]: !p[field] });
      notify(
        field === "is_featured"
          ? !p.is_featured
            ? `"${p.name}" featured on homepage`
            : `"${p.name}" removed from homepage`
          : !p.is_active
          ? `"${p.name}" is now live`
          : `"${p.name}" hidden from shop`
      );
      load();
      triggerAdminRefresh();
    } catch (err) {
      notify(err?.message || "Update failed.");
    }
  };

  const stepOrder = async (p, delta) => {
    const nextOrder = Math.max(0, Number(p.display_order || 0) + delta);
    try {
      await updateProduct(p.id, { display_order: nextOrder });
      load();
    } catch (err) {
      notify(err?.message || "Could not reorder.");
    }
  };

  const handleDelete = async (p) => {
    if (!confirm(`Archive "${p.name}"? Historical orders will remain safe.`)) return;
    await deleteProduct(p.id);
    notify(`"${p.name}" archived.`);
    load();
    triggerAdminRefresh();
  };

  const addVariantRow = () => {
    setForm((prev) => ({
      ...prev,
      has_variants: true,
      variants: [
        ...prev.variants,
        {
          sku: prev.sku ? `${prev.sku}-V${prev.variants.length + 1}` : "",
          label: "",
          flavour: "",
          weight: "",
          selling_price: prev.selling_price || "",
          stock_quantity: 0,
          low_stock_threshold: 3,
        },
      ],
    }));
  };

  const removeVariantRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-6 right-6 z-[120] bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-full shadow-2xl">
          {toast}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Products</h1>
          <p className="text-sm text-white/50">
            Star items to feature them on the homepage; adjust order with − / +.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] cursor-pointer"
        >
          <Plus size={15} /> Add Product
        </button>
      </div>

      {/* QUICK FILTER CHIPS */}
      <div className="flex flex-wrap gap-2">
        {[
          ["all", "All Products"],
          ["featured", "★ Featured"],
          ["low_stock", "Low Stock"],
          ["out_of_stock", "Out of Stock"],
          ["hidden", "Hidden"],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setQuickFilter(k)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              quickFilter === k
                ? "bg-red-600 border-red-600 text-white"
                : "border-white/15 text-white/65 hover:border-white/40 hover:text-white"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* SEARCH & CATEGORY */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, SKU, or brand..."
          className="flex-1 bg-[#0e0e0e] border border-white/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-red-600"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-[#0e0e0e] border border-white/15 rounded-xl px-4 py-2.5 text-sm outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {/* TABLE */}
      <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[820px]">
          <thead className="border-b border-white/10 text-[11px] font-mono uppercase tracking-[0.16em] text-white/45">
            <tr>
              <th className="p-4">Product</th>
              <th className="p-4">Category</th>
              <th className="p-4">Price</th>
              <th className="p-4">Stock</th>
              <th className="p-4">Homepage</th>
              <th className="p-4">Order</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {loading ? (
              <tr><td colSpan={8} className="p-8 text-center text-white/45">Loading products...</td></tr>
            ) : products.length === 0 ? (
              <tr><td colSpan={8} className="p-8 text-center text-white/45">No matching products found.</td></tr>
            ) : products.map((p) => {
              const img = resolveImageUrl(
                p.images?.find((i) => i.is_primary)?.image_url || p.images?.[0]?.image_url
              );
              const prices = p.has_variants && p.variants?.length
                ? p.variants.map((v) => Number(v.selling_price))
                : [Number(p.selling_price)];
              const minP = Math.min(...prices);
              const maxP = Math.max(...prices);
              return (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-lg bg-white/5 overflow-hidden shrink-0">
                        {img && <img src={img} alt="" className="w-full h-full object-cover" />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold truncate max-w-[220px]">{p.name}</p>
                        <p className="text-[11px] text-white/45 font-mono">
                          {p.sku}
                          {p.has_variants && p.variants?.length > 0 && ` · ${p.variants.length} variants`}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-white/75 text-xs">{p.category?.name || "—"}</td>
                  <td className="p-4 font-bold whitespace-nowrap">
                    {minP === maxP ? formatINR(minP) : `${formatINR(minP)} – ${formatINR(maxP)}`}
                  </td>
                  <td className="p-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono ${
                      p.available_stock <= 0 ? "bg-red-600/20 text-red-400" :
                      p.stock_status === "low_stock" ? "bg-amber-500/20 text-amber-400" :
                      "bg-emerald-500/15 text-emerald-400"
                    }`}>
                      {p.available_stock}
                    </span>
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => quickToggle(p, "is_featured")}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase border cursor-pointer transition-colors ${
                        p.is_featured
                          ? "border-red-600 bg-red-600/20 text-red-300"
                          : "border-white/15 text-white/35 hover:text-white"
                      }`}
                    >
                      <Star size={11} fill={p.is_featured ? "currentColor" : "none"} />
                      {p.is_featured ? "On" : "Off"}
                    </button>
                  </td>
                  <td className="p-4">
                    <div className="inline-flex items-center gap-1 border border-white/15 rounded-lg p-0.5 bg-black">
                      <button type="button" onClick={() => stepOrder(p, -1)} className="w-6 h-6 flex items-center justify-center hover:bg-white/10 rounded cursor-pointer">
                        <Minus size={11} />
                      </button>
                      <span className="w-6 text-center font-mono text-xs">{p.display_order ?? 0}</span>
                      <button type="button" onClick={() => stepOrder(p, 1)} className="w-6 h-6 flex items-center justify-center hover:bg-white/10 rounded cursor-pointer">
                        <Plus size={11} />
                      </button>
                    </div>
                  </td>
                  <td className="p-4">
                    <button
                      type="button"
                      onClick={() => quickToggle(p, "is_active")}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-mono uppercase cursor-pointer ${
                        p.is_active ? "bg-emerald-500/20 text-emerald-400" : "bg-white/10 text-white/45"
                      }`}
                    >
                      {p.is_active ? "Active" : "Hidden"}
                    </button>
                  </td>
                  <td className="p-4 text-right whitespace-nowrap space-x-1.5">
                    <Link
                      to={`/shop/product/${p.slug}`}
                      target="_blank"
                      title="View in Shop"
                      className="inline-flex p-2 rounded-lg border border-white/15 hover:border-white text-white/65"
                    >
                      <ExternalLink size={14} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      title="Edit"
                      className="p-2 rounded-lg border border-white/15 hover:border-white text-white/75 cursor-pointer"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      title="Archive"
                      className="p-2 rounded-lg border border-white/15 hover:border-red-600 hover:text-red-500 text-white/75 cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ADD / EDIT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#0e0e0e] border border-white/15 rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <h2 className="text-xl font-bold">{form.id ? "Edit Product" : "Add New Product"}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-white/60 hover:text-white cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/55 block mb-1.5">Product Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setForm((p) => ({
                        ...p,
                        name: val,
                        sku: p.sku_manual ? p.sku : makeSku(val),
                      }));
                    }}
                    placeholder="e.g. Whey Protein Chocolate 2KG"
                    className="w-full bg-black border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-red-600"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/55 block mb-1.5">Category *</label>
                  <select required value={form.category_id} onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-red-600">
                    <option value="">Select category</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/55 block mb-1.5">SKU * (auto-generated)</label>
                  <input
                    required
                    value={form.sku}
                    onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value, sku_manual: true }))}
                    className="w-full bg-black border border-white/15 rounded-xl px-3.5 py-2.5 text-sm font-mono outline-none focus:border-red-600"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/55 block mb-1.5">Brand</label>
                  <input value={form.brand} onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))} placeholder="e.g. ManFlag Select" className="w-full bg-black border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-red-600" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/55 block mb-1.5">Selling Price (₹) *</label>
                  <input required type="number" step="0.01" min="0" value={form.selling_price} onChange={(e) => setForm((p) => ({ ...p, selling_price: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-red-600" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/55 block mb-1.5">Original / MRP Price (₹)</label>
                  <input type="number" step="0.01" min="0" value={form.original_price} onChange={(e) => setForm((p) => ({ ...p, original_price: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-red-600" />
                </div>
                {!form.has_variants && (
                  <div>
                    <label className="text-[10px] font-mono uppercase text-white/55 block mb-1.5">Stock Qty</label>
                    <input type="number" min="0" value={form.stock_quantity} onChange={(e) => setForm((p) => ({ ...p, stock_quantity: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-red-600" />
                  </div>
                )}
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/55 block mb-1.5">Low-Stock Alert At</label>
                  <input type="number" min="0" value={form.low_stock_threshold} onChange={(e) => setForm((p) => ({ ...p, low_stock_threshold: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-red-600" />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase text-white/55 block mb-1.5">Short Description</label>
                <input value={form.short_description} onChange={(e) => setForm((p) => ({ ...p, short_description: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-red-600" />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase text-white/55 block mb-1.5">Full Description</label>
                <textarea rows={3} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-red-600" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <input placeholder="Weight (e.g. 2 KG)" value={form.weight} onChange={(e) => setForm((p) => ({ ...p, weight: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-3 py-2 text-xs outline-none" />
                <input placeholder="Serving Size" value={form.serving_size} onChange={(e) => setForm((p) => ({ ...p, serving_size: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-3 py-2 text-xs outline-none" />
                <input placeholder="Product Type" value={form.product_type} onChange={(e) => setForm((p) => ({ ...p, product_type: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-3 py-2 text-xs outline-none" />
                <input type="date" value={form.expiry_date} onChange={(e) => setForm((p) => ({ ...p, expiry_date: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-3 py-2 text-xs outline-none" />
              </div>

              {/* VISIBILITY & HOMEPAGE CONTROLS */}
              <div className="flex flex-wrap items-center gap-6 p-4 rounded-2xl border border-white/10 bg-black text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.is_active} onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))} className="accent-red-600" />
                  Active
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))} className="accent-red-600" />
                  Featured on Homepage
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.is_visible} onChange={(e) => setForm((p) => ({ ...p, is_visible: e.target.checked }))} className="accent-red-600" />
                  Visible in Store
                </label>
                <label className="inline-flex items-center gap-2">
                  <span className="text-white/55">Display Order:</span>
                  <input type="number" min="0" value={form.display_order} onChange={(e) => setForm((p) => ({ ...p, display_order: e.target.value }))} className="w-16 bg-[#0e0e0e] border border-white/15 rounded-lg px-2 py-1 text-xs" />
                </label>
              </div>

              {/* VARIANTS */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider cursor-pointer">
                    <input type="checkbox" checked={form.has_variants} onChange={(e) => setForm((p) => ({ ...p, has_variants: e.target.checked }))} className="accent-red-600" />
                    Variants (Flavour / Weight / Size)
                  </label>
                  <button type="button" onClick={addVariantRow} className="text-xs text-red-500 hover:underline cursor-pointer">
                    + Add Variant
                  </button>
                </div>

                {form.has_variants && form.variants.map((v, i) => (
                  <div key={i} className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-3 rounded-xl border border-white/10 bg-black items-center">
                    <input required placeholder="Label (Choc 1KG)" value={v.label} onChange={(e) => {
                      const next = [...form.variants]; next[i] = { ...next[i], label: e.target.value }; setForm((p) => ({ ...p, variants: next }));
                    }} className="col-span-2 bg-[#0e0e0e] border border-white/15 rounded-lg px-2.5 py-2 text-xs" />
                    <input required placeholder="SKU" value={v.sku} onChange={(e) => {
                      const next = [...form.variants]; next[i] = { ...next[i], sku: e.target.value }; setForm((p) => ({ ...p, variants: next }));
                    }} className="bg-[#0e0e0e] border border-white/15 rounded-lg px-2.5 py-2 text-xs font-mono" />
                    <input required type="number" step="0.01" placeholder="Price" value={v.selling_price} onChange={(e) => {
                      const next = [...form.variants]; next[i] = { ...next[i], selling_price: e.target.value }; setForm((p) => ({ ...p, variants: next }));
                    }} className="bg-[#0e0e0e] border border-white/15 rounded-lg px-2.5 py-2 text-xs" />
                    <input type="number" placeholder="Stock" value={v.stock_quantity} onChange={(e) => {
                      const next = [...form.variants]; next[i] = { ...next[i], stock_quantity: e.target.value }; setForm((p) => ({ ...p, variants: next }));
                    }} className="bg-[#0e0e0e] border border-white/15 rounded-lg px-2.5 py-2 text-xs" />
                    <button type="button" onClick={() => removeVariantRow(i)} className="text-xs text-red-400 hover:text-red-300 cursor-pointer">Remove</button>
                  </div>
                ))}
              </div>

              {/* IMAGES WITH LIVE PREVIEW */}
              <div className="space-y-3">
                <label className="text-[10px] font-mono uppercase text-white/55 block">Product Images</label>
                <div className="flex flex-wrap gap-3">
                  {form.existing_images.map((img) => (
                    <div key={img.id} className="relative w-20 h-20 rounded-xl overflow-hidden border border-white/15 group">
                      <img src={resolveImageUrl(img.image_url)} alt="" className="w-full h-full object-cover" />
                      {img.is_primary && (
                        <span className="absolute top-1 left-1 bg-emerald-500 text-black text-[8px] font-bold px-1.5 rounded">MAIN</span>
                      )}
                      <div className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1.5 transition-opacity">
                        <button type="button" title="Set Primary" onClick={async () => {
                          await setPrimaryProductImage(form.id, img.id);
                          setForm((p) => ({ ...p, existing_images: p.existing_images.map((it) => ({ ...it, is_primary: it.id === img.id })) }));
                        }} className={`p-1 rounded ${img.is_primary ? "bg-emerald-500 text-black" : "bg-white/20 text-white"} cursor-pointer`}>
                          <Check size={12} />
                        </button>
                        <button type="button" title="Delete" onClick={async () => {
                          await deleteProductImage(form.id, img.id);
                          setForm((p) => ({ ...p, existing_images: p.existing_images.filter((it) => it.id !== img.id) }));
                        }} className="p-1 rounded bg-red-600 text-white cursor-pointer">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}

                  {previews.map((url, idx) => (
                    <div key={url} className="relative w-20 h-20 rounded-xl overflow-hidden border border-red-600/60">
                      <img src={url} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setNewFiles((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/80 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  ))}
                </div>

                <label className="flex items-center justify-center gap-2 border border-dashed border-white/25 hover:border-red-600 rounded-xl p-4 text-xs text-white/65 cursor-pointer">
                  <Upload size={16} />
                  <span>Upload JPG / PNG / WebP images (max 4MB each)</span>
                  <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => setNewFiles((prev) => [...prev, ...Array.from(e.target.files || [])])} />
                </label>
              </div>

              {error && <p className="text-xs text-red-400 bg-red-600/10 border border-red-600/30 rounded-xl px-4 py-3">{error}</p>}

              <div className="flex justify-end gap-3 pt-2 border-t border-white/10">
                <button type="button" onClick={() => setModalOpen(false)} className="px-6 py-2.5 rounded-full border border-white/15 text-xs uppercase tracking-wider cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-7 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold uppercase tracking-wider disabled:opacity-60 cursor-pointer">
                  {saving ? "Saving..." : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
