import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { adjustInventory, fetchInventory, fetchInventoryTransactions } from "../../api/adminApi";
import { triggerAdminRefresh } from "../../components/Admin/AdminLayout";
import { Button, IconButton, ListState, Modal, PageHeader, Pager, SearchInput, StatusBadge, Tabs, TextField, Thumb } from "../../components/Admin/ui";
import { useFeedback } from "../../context/AdminFeedbackContext";
import { useAdminData } from "../../hooks/useAdminData";
import { errorText, formatWhen, STOCK_STATUS } from "../../lib/orders";

const REASONS = [
  { type: "restock", label: "New stock arrived", sign: 1 },
  { type: "correction", label: "Correct the count", sign: 0 },
  { type: "return_restore", label: "Customer return", sign: 1 },
  { type: "damaged", label: "Damaged", sign: -1 },
  { type: "expired", label: "Expired", sign: -1 },
  { type: "manual_reduce", label: "Remove (other)", sign: -1 },
];

const HISTORY_LABELS = {
  restock: "New stock", manual_add: "Added", manual_reduce: "Removed", correction: "Count corrected", damaged: "Damaged",
  expired: "Expired", return_restore: "Returned", sale_deduction: "Sold", reservation: "Kept for order", reservation_release: "Order released",
};

function AdjustModal({ row, onClose, onSaved }) {
  const { notify, fail } = useFeedback();
  const [reason, setReason] = useState(REASONS[0]);
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const amount = quantity === "" ? null : Number(quantity);
  const result = amount === null ? null : reason.sign === 0 ? amount : row.stock_quantity + reason.sign * amount;
  const problem = result === null ? "" : result < 0 ? `You only have ${row.stock_quantity}.` : result < row.reserved_quantity ? `${row.reserved_quantity} are kept for open orders.` : "";
  const valid = amount !== null && Number.isInteger(amount) && (reason.sign === 0 ? amount >= 0 : amount > 0) && !problem;
  const name = `${row.product_name}${row.variant_label ? ` (${row.variant_label})` : ""}`;

  const save = async (e) => {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    try {
      await adjustInventory({ product_id: row.product_id, product_variant_id: row.product_variant_id, type: reason.type, quantity: amount, reason: note || reason.label });
      notify(`${name}: now ${result} in shop`);
      triggerAdminRefresh();
      onSaved();
    } catch (err) {
      fail(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Modal
      title={row.product_name}
      subtitle={`${row.variant_label ? `${row.variant_label} · ` : ""}${row.stock_quantity} in shop now`}
      onClose={onClose}
      footer={<Button type="submit" form="adjust-stock" size="lg" variant="success" busy={busy} disabled={!valid} className="w-full">{valid ? `Save, ${result} in shop` : "Save"}</Button>}
    >
      <form id="adjust-stock" onSubmit={save} className="space-y-5">
        <div role="group" aria-label="What happened?" className="grid grid-cols-2 gap-2">
          {REASONS.map((r) => (
            <button key={r.type} type="button" aria-pressed={reason === r} onClick={() => setReason(r)} className={`min-h-12 px-3 rounded-xl text-sm font-semibold border cursor-pointer ${reason === r ? "bg-white text-black border-white" : "border-white/15 text-white/75 hover:border-white/40"}`}>
              {r.label}
            </button>
          ))}
        </div>
        <div>
          <TextField autoFocus label={reason.sign === 0 ? "How many are really in the shop?" : "How many?"} type="number" inputMode="numeric" min="0" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          {problem && <p role="alert" className="text-sm text-red-300 mt-2">{problem}</p>}
          {reason.sign === 1 && (
            <div className="flex gap-2 mt-3">
              {[5, 10, 20, 50].map((n) => (
                <Button key={n} size="sm" variant="secondary" className="flex-1" onClick={() => setQuantity(String((Number(quantity) || 0) + n))}>+{n}</Button>
              ))}
            </div>
          )}
        </div>
        <TextField label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Supplier name or bill number" />
      </form>
    </Modal>
  );
}

function StockHistory() {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAdminData(() => fetchInventoryTransactions({ page }).then((r) => r.data), page);
  const list = data?.data || [];
  return (
    <ListState loading={loading} error={error} onRetry={reload} empty={list.length === 0 && { title: "No stock changes yet" }}>
      <ul className="rounded-2xl border border-white/10 bg-[#0e0e0e] divide-y divide-white/10">
        {list.map((tx) => (
          <li key={tx.id} className="p-4 flex gap-4 text-sm">
            <div className="flex-1 min-w-0">
              <p className="font-semibold">{tx.product?.name}{tx.variant ? ` (${tx.variant.label})` : ""}</p>
              <p className="text-white/60 mt-0.5">{HISTORY_LABELS[tx.type] || tx.type}{tx.reason && tx.reason !== REASONS.find((r) => r.type === tx.type)?.label ? `: ${tx.reason}` : ""}</p>
              <p className="text-xs text-white/45 mt-1">{formatWhen(tx.created_at)} · {tx.user?.name || "Online order"}</p>
            </div>
            <p className="text-right tabular-nums shrink-0">
              {tx.change_quantity !== 0 && <span className={`font-bold ${tx.change_quantity > 0 ? "text-emerald-300" : "text-red-300"}`}>{tx.change_quantity > 0 ? "+" : "−"}{Math.abs(tx.change_quantity)}</span>}
              <span className="block text-xs text-white/50 mt-0.5">{tx.new_quantity} in shop</span>
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-3"><Pager page={data} onPage={setPage} /></div>
    </ListState>
  );
}

export default function AdminInventoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = searchParams.get("filter") || "all";
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const { data, error, loading, reload } = useAdminData(() => fetchInventory({ search }), search, { delay: search ? 250 : 0 });

  const stats = data?.stats || {};
  const order = { out_of_stock: 0, low_stock: 1, in_stock: 2 };
  const rows = (data?.data || [])
    .filter((r) => view === "all" || r.status === view)
    .sort((a, b) => order[a.status] - order[b.status]);

  return (
    <div className="space-y-4">
      <PageHeader title="Stock" text={data ? `${stats.units} units in shop${stats.reserved ? `, ${stats.reserved} kept for open orders` : ""}` : "What is on your shelf"} />
      <Tabs
        label="Stock"
        value={view}
        onChange={(filter) => setSearchParams(filter === "all" ? {} : { filter }, { replace: true })}
        options={[["all", "All", stats.total], ["out_of_stock", "Out of stock", stats.out], ["low_stock", "Low", stats.low], ["history", "History"]]}
      />

      {view === "history" ? <StockHistory /> : (
        <>
          <SearchInput value={search} onChange={setSearch} placeholder="Search product, flavour or code" />
          <ListState loading={loading} error={error} onRetry={reload} empty={rows.length === 0 && { title: search ? "No matching products" : "Nothing here", text: !search && view !== "all" ? "All your products are well stocked." : undefined }}>
            <ul className="space-y-2">
              {rows.map((row) => (
                <li key={`${row.product_id}-${row.product_variant_id}`} className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-3 sm:p-4 flex items-center gap-3 sm:gap-4">
                  <Thumb url={row.image_url} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold leading-snug line-clamp-2">{row.product_name}</p>
                    <p className="text-sm text-white/55 truncate">{row.variant_label || row.category_name}</p>
                    {row.status !== "in_stock" && <div className="mt-1.5 sm:hidden"><StatusBadge map={STOCK_STATUS} value={row.status} /></div>}
                  </div>
                  <div className="hidden sm:block"><StatusBadge map={STOCK_STATUS} value={row.status} /></div>
                  <div className="text-right w-12 sm:w-24">
                    <p className="text-xl font-extrabold tabular-nums">{row.available_stock}</p>
                    <p className="text-xs text-white/50">{row.reserved_quantity > 0 ? `+${row.reserved_quantity} kept` : "to sell"}</p>
                  </div>
                  <IconButton label={`Change stock of ${row.product_name}${row.variant_label ? ` ${row.variant_label}` : ""}`} icon={Plus} onClick={() => setSelected(row)} className="sm:hidden bg-white/[0.08]" />
                  <Button size="sm" variant="secondary" icon={Plus} onClick={() => setSelected(row)} className="max-sm:hidden">Stock</Button>
                </li>
              ))}
            </ul>
          </ListState>
        </>
      )}

      {selected && <AdjustModal row={selected} onClose={() => setSelected(null)} onSaved={() => { setSelected(null); reload(); }} />}
    </div>
  );
}
