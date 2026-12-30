import React, { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Pencil, Plus } from "lucide-react";
import { createCategory, deleteCategory, fetchAdminCategories, updateCategory } from "../../api/adminApi";
import { resolveImageUrl } from "../../api/shopApi";
import { Badge, Button, IconButton, ListState, Modal, PageHeader, Switch, TextField, Thumb } from "../../components/Admin/ui";
import { useFeedback } from "../../context/AdminFeedbackContext";
import { useAdminData } from "../../hooks/useAdminData";
import { errorText } from "../../lib/orders";
import { shrinkImage } from "../../lib/image";

const toFormData = (values) => {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.append(key, value));
  return data;
};

function CategoryForm({ category, nextOrder, onClose, onSaved }) {
  const { notify, fail, confirm } = useFeedback();
  const [name, setName] = useState(category?.name || "");
  const [description, setDescription] = useState(category?.description || "");
  const [active, setActive] = useState(category ? Boolean(category.is_active) : true);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);
  const image = preview || resolveImageUrl(category?.image_url);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const data = toFormData({ name, description, is_active: active ? "1" : "0", display_order: category?.display_order ?? nextOrder });
    if (file) data.append("image", file);
    try {
      await (category ? updateCategory(category.id, data) : createCategory(data));
      notify(`${name} saved`);
      onSaved();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  const remove = async () => {
    const ok = await confirm({ title: `Remove ${category.name}?`, text: "This category has no products, so nothing else changes.", confirmLabel: "Remove", danger: true });
    if (!ok) return;
    try {
      await deleteCategory(category.id);
      notify(`${category.name} removed`);
      onSaved();
    } catch (err) {
      fail(errorText(err));
    }
  };

  return (
    <Modal
      title={category ? "Edit category" : "Add category"}
      onClose={onClose}
      footer={
        <>
          {category && category.products_count === 0 && <Button variant="danger" className="mr-auto" onClick={remove}>Remove</Button>}
          <Button type="submit" form="category-form" busy={busy}>Save</Button>
        </>
      }
    >
      <form id="category-form" onSubmit={save} className="space-y-4">
        {error && <p role="alert" className="rounded-xl border border-red-500/50 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>}
        <TextField autoFocus label="Name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Protein" />
        <TextField label="Description (optional)" multiline rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        <label className="flex items-center gap-4 cursor-pointer text-sm text-white/75 focus-within:text-white">
          <span className="w-20 h-20 rounded-xl border-2 border-dashed border-white/20 overflow-hidden flex items-center justify-center shrink-0">
            {image ? <img src={image} alt="" className="w-full h-full object-cover" /> : <ImagePlus size={22} />}
          </span>
          {image ? "Change photo" : "Add photo (optional)"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={async (e) => {
              const picked = e.target.files[0];
              if (picked) shrinkImage(picked).then(setFile).catch((err) => setError(err.message));
            }}
          />
        </label>
        <Switch label="Show on website" checked={active} onChange={setActive} />
      </form>
    </Modal>
  );
}

export default function AdminCategoriesPage() {
  const { fail } = useFeedback();
  const { data, error, loading, reload } = useAdminData(() => fetchAdminCategories().then((r) => r.data));
  const [editing, setEditing] = useState(null);
  const [moved, setMoved] = useState(null); // new order shown at once, while it is being saved
  const moving = moved !== null && moved.from === data;
  const list = (moving ? moved.list : data) || [];

  const move = async (index, step) => {
    const next = [...list];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    setMoved({ from: data, list: next });
    try {
      // Renumber everything, so categories sharing the same number still end up in order
      await Promise.all(next.map((c, i) => (c.display_order === i + 1 ? null : updateCategory(c.id, toFormData({ display_order: i + 1 })))));
    } catch (err) {
      fail(errorText(err));
      setMoved(null);
    } finally {
      reload();
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Categories" text="Customers see them in this order.">
        <Button icon={Plus} onClick={() => setEditing({})}>Add category</Button>
      </PageHeader>

      <ListState loading={loading} error={error} onRetry={reload} empty={list.length === 0 && { title: "No categories yet", text: "Start with one, such as Protein or Accessories." }}>
        <ul className="space-y-2">
          {list.map((c, i) => (
            <li key={c.id} className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-3 flex items-center gap-2 sm:gap-3">
              <Thumb url={c.image_url} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold leading-snug line-clamp-2">{c.name}</p>
                <p className="text-sm text-white/55 flex items-center gap-2">{c.products_count} product{c.products_count === 1 ? "" : "s"} {!c.is_active && <Badge>Hidden</Badge>}</p>
              </div>
              <IconButton label={`Move ${c.name} up`} icon={ArrowUp} disabled={i === 0 || moving} onClick={() => move(i, -1)} className="border-0" />
              <IconButton label={`Move ${c.name} down`} icon={ArrowDown} disabled={i === list.length - 1 || moving} onClick={() => move(i, 1)} className="border-0" />
              <IconButton label={`Edit ${c.name}`} icon={Pencil} onClick={() => setEditing({ category: c })} />
            </li>
          ))}
        </ul>
      </ListState>

      {editing && (
        <CategoryForm category={editing.category} nextOrder={list.length + 1} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      )}
    </div>
  );
}
