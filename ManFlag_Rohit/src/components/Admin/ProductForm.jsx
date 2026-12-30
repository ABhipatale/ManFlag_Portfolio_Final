import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ImagePlus, Plus, Star, Trash2, X } from "lucide-react";
import { createProduct, deleteProductImage, setPrimaryProductImage, updateProduct } from "../../api/adminApi";
import { resolveImageUrl } from "../../api/shopApi";
import { useFeedback } from "../../context/AdminFeedbackContext";
import { errorText } from "../../lib/orders";
import { shrinkImage } from "../../lib/image";
import { triggerAdminRefresh } from "./AdminLayout";
import { Button, IconButton, Modal, SelectField, Switch, TextField } from "./ui";

const TEXT_FIELDS = ["name", "category_id", "brand", "short_description", "description", "weight", "serving_size", "product_type", "manufacturer", "expiry_date"];

const specsToText = (specs) => {
  if (!specs) return "";
  if (Array.isArray(specs)) return specs.map((s) => (typeof s === "string" ? s : `${s.label ?? s.name ?? ""}: ${s.value ?? ""}`)).join("\n");
  return Object.entries(specs).map(([name, value]) => `${name}: ${value}`).join("\n");
};

/** "Protein: 24 g" per line → { Protein: "24 g" } */
const textToSpecs = (text) =>
  Object.fromEntries(
    text.split("\n")
      .map((line) => {
        const at = line.indexOf(":");
        return at > 0 ? [line.slice(0, at).trim(), line.slice(at + 1).trim()] : [];
      })
      .filter(([name, value]) => name && value)
  );

const startValues = (product, categories) => ({
  name: product?.name || "",
  category_id: String(product?.category_id || (categories.length === 1 ? categories[0].id : "")),
  brand: product?.brand || "",
  selling_price: product ? String(Number(product.selling_price)) : "",
  original_price: product?.original_price ? String(Number(product.original_price)) : "",
  stock_quantity: product ? String(product.stock_quantity) : "",
  low_stock_threshold: product ? String(product.low_stock_threshold) : "",
  on_website: product ? Boolean(product.is_active && product.is_visible) : true,
  is_featured: Boolean(product?.is_featured),
  display_order: String(product?.display_order ?? 0),
  has_variants: Boolean(product?.has_variants),
  options: (product?.variants || []).map((v) => ({
    key: `v${v.id}`,
    id: v.id,
    label: v.label,
    flavour: v.flavour,
    size: v.size,
    selling_price: String(Number(v.selling_price)),
    original_price: v.original_price ? String(Number(v.original_price)) : "",
    stock_quantity: String(v.stock_quantity),
    savedStock: String(v.stock_quantity),
    is_active: Boolean(v.is_active),
  })),
  short_description: product?.short_description || "",
  description: product?.description || "",
  weight: product?.weight || "",
  serving_size: product?.serving_size || "",
  product_type: product?.product_type || "",
  manufacturer: product?.manufacturer || "",
  expiry_date: product?.expiry_date ? String(product.expiry_date).slice(0, 10) : "",
  sku: product?.sku || "",
  specs: specsToText(product?.specifications),
});

const words = (text) => [...new Set(text.split(",").map((t) => t.trim()).filter(Boolean))];

/** Type "Chocolate, Vanilla" and "1 kg, 2 kg" once, and get all four options. */
function OptionBuilder({ existing, onAdd }) {
  const [flavours, setFlavours] = useState("");
  const [sizes, setSizes] = useState("");
  const [price, setPrice] = useState("");

  const flavourList = words(flavours);
  const sizeList = words(sizes);
  const fresh = (flavourList.length ? flavourList : [""])
    .flatMap((flavour) => (sizeList.length ? sizeList : [""]).map((size) => ({ flavour, size, label: [flavour, size].filter(Boolean).join(" / ") })))
    .filter((o) => o.label && !existing.some((e) => e.label.toLowerCase() === o.label.toLowerCase()));

  return (
    <div className="rounded-xl bg-white/[0.04] p-4 space-y-3">
      <div className="grid sm:grid-cols-3 gap-3">
        <TextField label="Flavours or colours" value={flavours} onChange={(e) => setFlavours(e.target.value)} placeholder="Chocolate, Vanilla" />
        <TextField label="Sizes" value={sizes} onChange={(e) => setSizes(e.target.value)} placeholder="1 kg, 2 kg" />
        <TextField label="Price for these" prefix="₹" type="number" inputMode="decimal" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} />
      </div>
      <Button
        size="sm"
        variant="secondary"
        icon={Plus}
        disabled={fresh.length === 0}
        onClick={() => {
          onAdd(fresh.map((o, i) => ({ ...o, key: `n${Date.now()}${i}`, selling_price: price, original_price: "", stock_quantity: "", savedStock: null, is_active: true })));
          setFlavours("");
          setSizes("");
        }}
      >
        {fresh.length > 0 ? `Add ${fresh.length} option${fresh.length > 1 ? "s" : ""}` : "Add options"}
      </Button>
      <p className="text-xs text-white/50">Separate with commas. You can fill in only one of the two.</p>
    </div>
  );
}

function OptionRow({ option, onChange, onRemove }) {
  const field = (name, label, props = {}) => (
    <TextField label={label} type="number" inputMode="decimal" min="0" value={option[name]} onChange={(e) => onChange({ [name]: e.target.value })} {...props} />
  );
  return (
    <div className="rounded-xl border border-white/12 p-3 space-y-3">
      <div className="flex items-end gap-2">
        <TextField label="Option name" className="flex-1" required value={option.label} onChange={(e) => onChange({ label: e.target.value })} />
        <IconButton label={`Remove ${option.label || "option"}`} icon={Trash2} onClick={onRemove} />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {field("selling_price", "Price", { prefix: "₹", required: true, step: "0.01" })}
        {field("original_price", "MRP", { prefix: "₹", step: "0.01" })}
        {field("stock_quantity", "In shop", { placeholder: "0", step: "1" })}
      </div>
      <Switch label="Available to sell" checked={option.is_active} onChange={(is_active) => onChange({ is_active })} />
    </div>
  );
}

function Photos({ saved, files, onAddFiles, onRemoveFile, onRemoveSaved, onMakeMain }) {
  const previews = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  return (
    <div>
      <p className="text-[13px] font-medium text-white/75 mb-1.5">Photos</p>
      <div className="flex flex-wrap gap-3">
        {saved.map((img) => (
          <div key={img.id} className="w-24">
            <img src={resolveImageUrl(img.image_url)} alt={img.is_primary ? "Main photo" : "Product photo"} className={`w-24 h-24 rounded-xl object-cover border-2 ${img.is_primary ? "border-red-500" : "border-transparent"}`} />
            <div className="flex justify-between">
              <IconButton label={img.is_primary ? "Main photo" : "Use as main photo"} icon={Star} disabled={img.is_primary} onClick={() => onMakeMain(img)} className={`border-0 ${img.is_primary ? "text-red-400" : ""}`} />
              <IconButton label="Delete photo" icon={Trash2} onClick={() => onRemoveSaved(img)} className="border-0" />
            </div>
          </div>
        ))}
        {previews.map((url, i) => (
          <div key={url} className="w-24">
            <img src={url} alt="New photo" className="w-24 h-24 rounded-xl object-cover" />
            <div className="flex items-center justify-between">
              <span className="text-xs text-emerald-300 pl-1">New</span>
              <IconButton label="Remove photo" icon={X} onClick={() => onRemoveFile(i)} className="border-0" />
            </div>
          </div>
        ))}
        <label className="w-24 h-24 rounded-xl border-2 border-dashed border-white/20 hover:border-red-500 focus-within:border-red-500 flex flex-col items-center justify-center gap-1.5 text-xs text-white/65 cursor-pointer">
          <ImagePlus size={22} />
          Add photo
          <input
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => {
              onAddFiles([...e.target.files]);
              e.target.value = "";
            }}
          />
        </label>
      </div>
    </div>
  );
}

export default function ProductForm({ product, categories, onClose, onSaved }) {
  const { notify, fail, confirm } = useFeedback();
  const [initial] = useState(() => startValues(product, categories));
  const [form, setForm] = useState(initial);
  const [saved, setSaved] = useState(product?.images || []);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const errorRef = useRef(null);
  const photosChanged = useRef(false);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const bind = (name) => ({ value: form[name], onChange: (e) => set({ [name]: e.target.value }) });
  const changed = files.length > 0 || JSON.stringify(form) !== JSON.stringify(initial);

  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: "center" });
  }, [error]);

  const close = async () => {
    if (changed && !(await confirm({ title: "Leave without saving?", text: "Your changes to this product will be lost.", confirmLabel: "Leave", cancelLabel: "Keep editing", danger: true }))) return;
    if (photosChanged.current) onSaved();
    onClose();
  };

  const addFiles = async (picked) => {
    for (const file of picked) {
      try {
        const small = await shrinkImage(file);
        setFiles((list) => (list.length + saved.length < 8 ? [...list, small] : list));
      } catch (err) {
        fail(err.message);
      }
    }
  };

  const removeSaved = async (img) => {
    if (!(await confirm({ title: "Delete this photo?", text: "The photo is removed from your website straight away.", confirmLabel: "Delete photo", danger: true }))) return;
    try {
      await deleteProductImage(product.id, img.id);
      photosChanged.current = true;
      setSaved((list) => {
        const rest = list.filter((i) => i.id !== img.id);
        return img.is_primary && rest[0] ? [{ ...rest[0], is_primary: true }, ...rest.slice(1)] : rest;
      });
    } catch (err) {
      fail(errorText(err));
    }
  };

  const makeMain = async (img) => {
    try {
      await setPrimaryProductImage(product.id, img.id);
      photosChanged.current = true;
      setSaved((list) => list.map((i) => ({ ...i, is_primary: i.id === img.id })));
    } catch (err) {
      fail(errorText(err));
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");
    if (form.has_variants && form.options.length === 0) {
      setError("Add at least one option, or switch options off.");
      return;
    }

    setBusy(true);
    const data = new FormData();
    // Blank text is sent too, so clearing a field really clears it
    TEXT_FIELDS.forEach((name) => data.append(name, form[name]));
    data.append("specifications", JSON.stringify(textToSpecs(form.specs)));
    data.append("has_variants", form.has_variants ? "1" : "0");
    data.append("is_featured", form.is_featured ? "1" : "0");
    data.append("display_order", form.display_order || "0");
    if (!product || form.on_website !== initial.on_website) {
      data.append("is_active", form.on_website ? "1" : "0");
      data.append("is_visible", form.on_website ? "1" : "0");
    }
    if (form.sku.trim()) data.append("sku", form.sku.trim());
    if (form.low_stock_threshold !== "") data.append("low_stock_threshold", form.low_stock_threshold);
    if (form.has_variants) {
      data.append("variants", JSON.stringify(form.options.map((o) => ({
        id: o.id,
        label: o.label,
        flavour: o.flavour,
        size: o.size,
        selling_price: o.selling_price,
        original_price: o.original_price,
        is_active: o.is_active,
        // Only when edited here: a sale may have changed the stock since this form was opened
        ...(o.stock_quantity !== o.savedStock ? { stock_quantity: o.stock_quantity || 0 } : {}),
      }))));
    } else {
      data.append("selling_price", form.selling_price);
      data.append("original_price", form.original_price);
      if (form.stock_quantity !== initial.stock_quantity) data.append("stock_quantity", form.stock_quantity || "0");
    }
    files.forEach((file) => data.append("images[]", file));

    try {
      await (product ? updateProduct(product.id, data) : createProduct(data));
      notify(product ? `${form.name} saved` : `${form.name} added`);
      triggerAdminRefresh();
      onSaved();
      onClose();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={product ? "Edit product" : "Add product"}
      size="lg"
      onClose={close}
      footer={
        <>
          <Button variant="secondary" onClick={close}>Cancel</Button>
          <Button type="submit" form="product-form" busy={busy} className="flex-1 sm:flex-none sm:min-w-44">{product ? "Save changes" : "Add product"}</Button>
        </>
      }
    >
      <form id="product-form" onSubmit={save} className="space-y-6">
        {error && <p ref={errorRef} role="alert" className="rounded-xl border border-red-500/50 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>}

        <Photos saved={saved} files={files} onAddFiles={addFiles} onRemoveFile={(i) => setFiles((l) => l.filter((_, n) => n !== i))} onRemoveSaved={removeSaved} onMakeMain={makeMain} />

        <div className="grid sm:grid-cols-2 gap-4">
          <TextField label="Product name" required maxLength={255} className="sm:col-span-2" {...bind("name")} />
          <SelectField label="Category" required {...bind("category_id")}>
            <option value="">Choose…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </SelectField>
          <TextField label="Brand (optional)" {...bind("brand")} />
        </div>

        <div className="space-y-4 border-t border-white/10 pt-4">
          <Switch label="Comes in different flavours or sizes" checked={form.has_variants} onChange={(has_variants) => set({ has_variants })} />
          {form.has_variants ? (
            <div className="space-y-3">
              {form.options.map((o) => (
                <OptionRow
                  key={o.key}
                  option={o}
                  onChange={(patch) => set({ options: form.options.map((x) => (x.key === o.key ? { ...x, ...patch } : x)) })}
                  onRemove={() => set({ options: form.options.filter((x) => x.key !== o.key) })}
                />
              ))}
              <OptionBuilder existing={form.options} onAdd={(list) => set({ options: [...form.options, ...list] })} />
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <TextField label="Selling price" prefix="₹" type="number" inputMode="decimal" min="0" step="0.01" required {...bind("selling_price")} />
              <TextField label="MRP (optional)" prefix="₹" type="number" inputMode="decimal" min="0" step="0.01" hint="Shown crossed out" {...bind("original_price")} />
              <TextField label="How many in shop" type="number" inputMode="numeric" min="0" step="1" placeholder="0" {...bind("stock_quantity")} />
            </div>
          )}
        </div>

        <div className="border-t border-white/10 pt-3 grid sm:grid-cols-2 gap-x-6">
          <Switch label="Show on website" checked={form.on_website} onChange={(on_website) => set({ on_website })} />
          <Switch label="Feature on homepage" checked={form.is_featured} onChange={(is_featured) => set({ is_featured })} />
        </div>

        <details onInvalidCapture={(e) => { e.currentTarget.open = true; }} className="group border-t border-white/10 pt-2">
          <summary className="min-h-12 flex items-center justify-between text-sm font-semibold cursor-pointer list-none">
            Description and more details
            <ChevronDown size={18} className="transition-transform group-open:rotate-180" />
          </summary>
          <div className="grid sm:grid-cols-2 gap-4 pt-2">
            <TextField label="Short line under the name" maxLength={500} className="sm:col-span-2" {...bind("short_description")} />
            <TextField label="Full description" multiline rows={5} className="sm:col-span-2" {...bind("description")} />
            <TextField label="Specifications, one per line" multiline rows={4} className="sm:col-span-2" placeholder={"Protein per serving: 24 g\nServings: 30"} {...bind("specs")} />
            <TextField label="Weight" placeholder="1 kg" {...bind("weight")} />
            <TextField label="Serving size" placeholder="30 g" {...bind("serving_size")} />
            <TextField label="Product type" placeholder="Whey isolate" {...bind("product_type")} />
            <TextField label="Manufacturer" {...bind("manufacturer")} />
            <TextField label="Expiry date" type="date" {...bind("expiry_date")} />
            <TextField label="Warn me when stock falls to" type="number" inputMode="numeric" min="0" step="1" placeholder="Default from Settings" {...bind("low_stock_threshold")} />
            <TextField label="Product code (SKU)" hint="Leave empty to create one automatically" {...bind("sku")} />
            <TextField label="Homepage position" type="number" inputMode="numeric" min="0" step="1" hint="Smaller numbers come first" {...bind("display_order")} />
          </div>
        </details>
      </form>
    </Modal>
  );
}
