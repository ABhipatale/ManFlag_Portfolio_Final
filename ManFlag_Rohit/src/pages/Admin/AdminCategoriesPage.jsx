import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, X, ArrowUp, ArrowDown } from "lucide-react";
import {
  createCategory,
  deleteCategory,
  fetchAdminCategories,
  updateCategory,
} from "../../api/adminApi";
import { resolveImageUrl } from "../../api/shopApi";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ id: null, name: "", description: "", display_order: 0, is_active: true });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2400);
  };

  const load = () => {
    setLoading(true);
    fetchAdminCategories()
      .then((res) => setCategories(res.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview(null);
      return;
    }
    const u = URL.createObjectURL(imageFile);
    setImagePreview(u);
    return () => URL.revokeObjectURL(u);
  }, [imageFile]);

  const openNew = () => {
    setForm({ id: null, name: "", description: "", display_order: categories.length + 1, is_active: true });
    setImageFile(null);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setForm({
      id: cat.id,
      name: cat.name,
      description: cat.description || "",
      display_order: cat.display_order ?? 0,
      is_active: Boolean(cat.is_active),
    });
    setImageFile(null);
    setError("");
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("name", form.name);
      fd.append("description", form.description);
      fd.append("display_order", String(form.display_order ?? 0));
      fd.append("is_active", form.is_active ? "1" : "0");
      if (imageFile) fd.append("image", imageFile);

      if (form.id) {
        await updateCategory(form.id, fd);
        notify("Category updated.");
      } else {
        await createCategory(fd);
        notify("Category created.");
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err?.message || "Failed to save category.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (cat) => {
    const fd = new FormData();
    fd.append("is_active", cat.is_active ? "0" : "1");
    await updateCategory(cat.id, fd);
    notify(cat.is_active ? `"${cat.name}" hidden` : `"${cat.name}" visible`);
    load();
  };

  const moveOrder = async (cat, delta) => {
    const fd = new FormData();
    fd.append("display_order", String(Math.max(0, Number(cat.display_order || 0) + delta)));
    await updateCategory(cat.id, fd);
    load();
  };

  const handleDelete = async (cat) => {
    if (!confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await deleteCategory(cat.id);
      notify(`"${cat.name}" archived.`);
      load();
    } catch (err) {
      notify(err?.message || "Cannot delete this category.");
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-6 right-6 z-[120] bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-full shadow-2xl">
          {toast}
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Categories</h1>
          <p className="text-sm text-white/50">Organize supplements, accessories, and gym equipment.</p>
        </div>
        <button type="button" onClick={openNew} className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] cursor-pointer">
          <Plus size={15} /> Add Category
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <p className="text-sm text-white/45">Loading...</p>
        ) : categories.length === 0 ? (
          <p className="text-sm text-white/45">No categories yet.</p>
        ) : categories.map((cat) => (
          <div key={cat.id} className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-white/5 overflow-hidden shrink-0 border border-white/10">
                  {cat.image_url && <img src={resolveImageUrl(cat.image_url)} alt="" className="w-full h-full object-cover" />}
                </div>
                <div className="min-w-0">
                  <p className="font-bold truncate">{cat.name}</p>
                  <p className="text-xs text-white/45">{cat.products_count ?? 0} product{cat.products_count === 1 ? "" : "s"}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleActive(cat)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-mono uppercase cursor-pointer shrink-0 ${
                  cat.is_active ? "bg-emerald-500/20 text-emerald-400" : "bg-white/10 text-white/45"
                }`}
              >
                {cat.is_active ? "Active" : "Hidden"}
              </button>
            </div>

            {cat.description && (
              <p className="text-xs text-white/55 line-clamp-2">{cat.description}</p>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <div className="inline-flex items-center gap-1 text-xs font-mono text-white/55">
                <button type="button" onClick={() => moveOrder(cat, -1)} className="p-1.5 rounded hover:bg-white/10 cursor-pointer" title="Move Up">
                  <ArrowUp size={13} />
                </button>
                <span>#{cat.display_order}</span>
                <button type="button" onClick={() => moveOrder(cat, 1)} className="p-1.5 rounded hover:bg-white/10 cursor-pointer" title="Move Down">
                  <ArrowDown size={13} />
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => openEdit(cat)} className="p-2 rounded-lg border border-white/15 hover:border-white cursor-pointer">
                  <Pencil size={13} />
                </button>
                <button type="button" onClick={() => handleDelete(cat)} className="p-2 rounded-lg border border-white/15 hover:border-red-600 hover:text-red-500 cursor-pointer">
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0e0e0e] border border-white/15 rounded-3xl p-6 space-y-5">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold">{form.id ? "Edit Category" : "New Category"}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/55 block mb-1">Category Name *</label>
                <input required placeholder="e.g. Protein Supplements" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-red-600" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/55 block mb-1">Description</label>
                <textarea rows={2} placeholder="Optional short description" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-red-600" />
              </div>
              <div className="flex items-center justify-between gap-4">
                <label className="text-xs text-white/60 flex items-center gap-2">
                  Order
                  <input type="number" min="0" value={form.display_order} onChange={(e) => setForm((p) => ({ ...p, display_order: e.target.value }))} className="w-16 bg-black border border-white/15 rounded-lg px-2 py-1 text-xs" />
                </label>
                <label className="text-xs flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.is_active} onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))} className="accent-red-600" />
                  Active
                </label>
              </div>
              <div className="space-y-2">
                {imagePreview && (
                  <img src={imagePreview} alt="" className="w-20 h-20 rounded-xl object-cover border border-white/15" />
                )}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="text-xs text-white/60 w-full" />
              </div>
              {error && <p className="text-xs text-red-400">{error}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-5 py-2 rounded-full border border-white/15 text-xs cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2 rounded-full bg-red-600 text-white text-xs font-bold cursor-pointer">
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
