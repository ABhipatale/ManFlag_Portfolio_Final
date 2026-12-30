import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Archive, ArchiveRestore, ExternalLink, Pencil, Plus, Star } from "lucide-react";
import { deleteProduct, fetchAdminCategories, fetchAdminProducts, restoreProduct, updateProduct } from "../../api/adminApi";
import { formatINR } from "../../api/shopApi";
import { triggerAdminRefresh } from "../../components/Admin/AdminLayout";
import ProductForm from "../../components/Admin/ProductForm";
import { Badge, Button, IconButton, inputClass, ListState, PageHeader, Pager, SearchInput, Switch, Tabs, Thumb } from "../../components/Admin/ui";
import { useFeedback } from "../../context/AdminFeedbackContext";
import { useAdminData } from "../../hooks/useAdminData";
import { errorText } from "../../lib/orders";

const VIEWS = {
  all: {},
  featured: { featured: 1 },
  low: { stock: "low_stock" },
  out: { stock: "out_of_stock" },
  hidden: { status: "inactive" },
  archived: { status: "archived" },
};

const isLive = (p) => Boolean(p.is_active && p.is_visible);

function ProductRow({ product: p, archived, busy, onEdit, onToggle, onArchive, onRestore }) {
  const out = p.available_stock <= 0;
  const low = !out && p.stock_status === "low_stock";
  return (
    <li className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-3 sm:p-4 flex flex-wrap items-center gap-x-4 gap-y-2">
      <button type="button" disabled={archived} onClick={onEdit} className="flex-1 basis-64 min-w-0 flex items-center gap-3 text-left cursor-pointer disabled:cursor-default">
        <Thumb url={p.images?.[0]?.image_url} className="w-16 h-16" />
        <span className="min-w-0">
          <span className="block font-semibold truncate">{p.name}</span>
          <span className="block text-sm text-white/55 truncate">{[p.category?.name, p.brand].filter(Boolean).join(" · ")}</span>
          <span className="flex flex-wrap items-center gap-2 mt-1 text-sm">
            <span className="font-bold tabular-nums">{p.has_variants ? "From " : ""}{formatINR(p.selling_price)}</span>
            {out ? <Badge tone="red">Out of stock</Badge> : low ? <Badge tone="amber">{p.available_stock} left</Badge> : <span className="text-white/55">{p.available_stock} left</span>}
          </span>
        </span>
      </button>
      {archived ? (
        <Button size="sm" variant="secondary" icon={ArchiveRestore} busy={busy} onClick={onRestore}>Bring back</Button>
      ) : (
        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          <Switch label={isLive(p) ? "On website" : "Hidden"} checked={isLive(p)} disabled={busy} onChange={(on) => onToggle({ is_active: on, is_visible: on }, on ? "is now on your website" : "is hidden from your website")} />
          <span className="flex-1" />
          <IconButton label={p.is_featured ? "Remove from homepage" : "Feature on homepage"} aria-pressed={p.is_featured} icon={Star} disabled={busy} onClick={() => onToggle({ is_featured: !p.is_featured }, p.is_featured ? "removed from homepage" : "is featured on homepage")} className={p.is_featured ? "!text-amber-300 [&>svg]:fill-current" : ""} />
          {isLive(p) && <IconButton as="a" label="See on website" icon={ExternalLink} href={`/shop/product/${p.slug}`} target="_blank" rel="noreferrer" className="max-sm:hidden" />}
          <IconButton label={`Archive ${p.name}`} icon={Archive} disabled={busy} onClick={onArchive} />
          <IconButton label={`Edit ${p.name}`} icon={Pencil} onClick={onEdit} />
        </div>
      )}
    </li>
  );
}

export default function AdminProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { notify, fail, confirm } = useFeedback();
  const [view, setView] = useState("all");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null, or { product } with product undefined for a new one
  const [busyId, setBusyId] = useState(null);

  const params = { ...VIEWS[view], search, category_id: category || undefined, page, per_page: 24 };
  const { data, error, loading, reload } = useAdminData(() => fetchAdminProducts(params).then((r) => r.data), JSON.stringify(params), { delay: search ? 250 : 0 });
  const categories = useAdminData(() => fetchAdminCategories().then((r) => r.data));
  const categoryList = categories.data || [];
  const needsCategory = categories.data?.length === 0; // a new shop: every product needs a category first

  const adding = searchParams.get("new") === "1";
  const form = editing || (adding && categoryList.length > 0 ? {} : null);
  const closeForm = () => {
    setEditing(null);
    if (adding) setSearchParams({}, { replace: true });
  };

  const run = async (product, request, done) => {
    setBusyId(product.id);
    try {
      await request();
      notify(done);
      reload();
      triggerAdminRefresh();
    } catch (err) {
      fail(errorText(err));
    } finally {
      setBusyId(null);
    }
  };

  const archive = async (p) => {
    const ok = await confirm({
      title: `Archive ${p.name}?`,
      text: "It disappears from your website and the counter. Old orders and reports keep it, and you can bring it back from the Archived tab.",
      confirmLabel: "Archive",
      danger: true,
    });
    if (ok) run(p, () => deleteProduct(p.id), `${p.name} archived`);
  };

  const change = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const list = data?.data || [];
  const filtering = search || category || view !== "all";

  return (
    <div className="space-y-4">
      <PageHeader title="Products" text={data ? `${data.total} product${data.total === 1 ? "" : "s"}` : undefined}>
        <Button icon={Plus} disabled={!categoryList.length} onClick={() => setEditing({})}>Add product</Button>
      </PageHeader>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput value={search} onChange={change(setSearch)} placeholder="Search name, brand or code" className="flex-1" />
        <select aria-label="Category" value={category} onChange={(e) => change(setCategory)(e.target.value)} className={`${inputClass} sm:w-56 bg-[#0e0e0e]`}>
          <option value="">All categories</option>
          {categoryList.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <Tabs
        label="Show"
        value={view}
        onChange={change(setView)}
        options={[["all", "All"], ["featured", "On homepage"], ["low", "Low stock"], ["out", "Out of stock"], ["hidden", "Hidden"], ["archived", "Archived"]]}
      />

      <ListState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={list.length === 0 && (filtering
          ? { title: "No products here", text: "Try another search or filter." }
          : needsCategory
          ? { title: "First add a category", text: "For example Protein or Gym Accessories. Then you can add your products.", action: <Button as={Link} to="/admin/categories" icon={Plus}>Add a category</Button> }
          : { title: "Add your first product", text: "A name, a price and a photo are enough to start.", action: <Button icon={Plus} onClick={() => setEditing({})}>Add product</Button> })}
      >
        <ul className="space-y-2">
          {list.map((p) => (
            <ProductRow
              key={p.id}
              product={p}
              archived={view === "archived"}
              busy={busyId === p.id}
              onEdit={() => setEditing({ product: p })}
              onToggle={(patch, text) => run(p, () => updateProduct(p.id, patch), `${p.name} ${text}`)}
              onArchive={() => archive(p)}
              onRestore={() => run(p, () => restoreProduct(p.id), `${p.name} is back. It stays hidden until you show it.`)}
            />
          ))}
        </ul>
        <Pager page={data} onPage={setPage} />
      </ListState>

      {form && <ProductForm key={form.product?.id || "new"} product={form.product} categories={categoryList} onClose={closeForm} onSaved={reload} />}
    </div>
  );
}
