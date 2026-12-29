import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { X, Plus } from "lucide-react";
import {
  adjustInventory,
  fetchInventory,
  fetchInventoryTransactions,
} from "../../api/adminApi";
import { triggerAdminRefresh } from "../../components/Admin/AdminLayout";

export default function AdminInventoryPage() {
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState("stock");
  const [rows, setRows] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [filter, setFilter] = useState(searchParams.get("filter") || "all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [adj, setAdj] = useState({ type: "restock", quantity: "", reason: "" });
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2400);
  };

  const loadStock = () => {
    fetchInventory({ filter, search }).then((res) => setRows(res.data || []));
  };

  const loadTx = () => {
    fetchInventoryTransactions().then((res) => setTransactions(res.data?.data || []));
  };

  useEffect(() => {
    if (tab === "stock") loadStock();
    else loadTx();
  }, [tab, filter, search]);

  const quickRestock = async (row, qty) => {
    try {
      await adjustInventory({
        product_id: row.product_id,
        product_variant_id: row.product_variant_id,
        type: "restock",
        quantity: qty,
        reason: `Quick restock (+${qty})`,
      });
      notify(`+${qty} added to ${row.product_name}`);
      loadStock();
      triggerAdminRefresh();
    } catch (err) {
      notify(err?.message || "Restock failed.");
    }
  };

  const handleAdjust = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await adjustInventory({
        product_id: selected.product_id,
        product_variant_id: selected.product_variant_id,
        type: adj.type,
        quantity: Number(adj.quantity),
        reason: adj.reason,
      });
      notify("Stock updated.");
      setSelected(null);
      setAdj({ type: "restock", quantity: "", reason: "" });
      loadStock();
      triggerAdminRefresh();
    } catch (err) {
      const first = err?.errors ? Object.values(err.errors).flat()[0] : null;
      setError(first || err?.message || "Adjustment failed.");
    } finally {
      setSaving(false);
    }
  };

  const lowCount = rows.filter((r) => r.status === "low_stock").length;
  const outCount = rows.filter((r) => r.status === "out_of_stock").length;
  const reservedTotal = rows.reduce((s, r) => s + Number(r.reserved_quantity || 0), 0);

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-6 right-6 z-[120] bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-full shadow-2xl">
          {toast}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Inventory</h1>
          <p className="text-sm text-white/50">Use +5 / +10 for instant restocks or open Adjust for exact edits.</p>
        </div>
        <div className="inline-flex rounded-full border border-white/15 p-1 bg-[#0e0e0e]">
          {[["stock", "Current Stock"], ["history", "Audit History"]].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                tab === k ? "bg-red-600 text-white" : "text-white/60 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === "stock" && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-white/10 bg-[#0e0e0e] p-4">
            <p className="text-[11px] text-white/50">Items Listed</p>
            <p className="text-xl font-extrabold mt-1">{rows.length}</p>
          </div>
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
            <p className="text-[11px] text-amber-300/80">Low Stock</p>
            <p className="text-xl font-extrabold text-amber-400 mt-1">{lowCount}</p>
          </div>
          <div className="rounded-xl border border-red-600/25 bg-red-600/5 p-4">
            <p className="text-[11px] text-red-300/80">Out of Stock</p>
            <p className="text-xl font-extrabold text-red-400 mt-1">{outCount}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0e0e0e] p-4">
            <p className="text-[11px] text-white/50">Reserved (Pending)</p>
            <p className="text-xl font-extrabold text-white mt-1">{reservedTotal}</p>
          </div>
        </div>
      )}

      {tab === "stock" ? (
        <>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product or SKU..."
              className="flex-1 bg-[#0e0e0e] border border-white/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-red-600"
            />
            <div className="flex flex-wrap gap-2">
              {[["all", "All"], ["low_stock", "Low Stock"], ["out_of_stock", "Out of Stock"], ["in_stock", "In Stock"]].map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFilter(k)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    filter === k ? "bg-red-600 border-red-600 text-white" : "border-white/15 text-white/65"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[760px]">
              <thead className="border-b border-white/10 text-[11px] font-mono uppercase text-white/45">
                <tr>
                  <th className="p-4">Product / Variant</th>
                  <th className="p-4">SKU</th>
                  <th className="p-4">Physical</th>
                  <th className="p-4">Reserved</th>
                  <th className="p-4">Available</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Quick Restock / Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {rows.length === 0 ? (
                  <tr><td colSpan={7} className="p-8 text-center text-white/45">No matching inventory rows.</td></tr>
                ) : rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.02]">
                    <td className="p-4">
                      <p className="font-semibold">{row.product_name}</p>
                      {row.variant_label && <p className="text-xs text-white/50">{row.variant_label}</p>}
                    </td>
                    <td className="p-4 font-mono text-xs text-white/60">{row.sku}</td>
                    <td className="p-4 font-mono">{row.stock_quantity}</td>
                    <td className="p-4 font-mono text-amber-400">{row.reserved_quantity}</td>
                    <td className="p-4 font-mono font-bold">{row.available_stock}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono uppercase ${
                        row.status === "out_of_stock" ? "bg-red-600/20 text-red-400" :
                        row.status === "low_stock" ? "bg-amber-500/20 text-amber-400" :
                        "bg-emerald-500/15 text-emerald-400"
                      }`}>
                        {row.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="p-4 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => quickRestock(row, 5)}
                        className="inline-flex items-center gap-0.5 px-2.5 py-1.5 rounded-full bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[11px] font-mono font-bold cursor-pointer transition-colors"
                      >
                        <Plus size={11} />5
                      </button>
                      <button
                        type="button"
                        onClick={() => quickRestock(row, 10)}
                        className="inline-flex items-center gap-0.5 px-2.5 py-1.5 rounded-full bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white text-[11px] font-mono font-bold cursor-pointer transition-colors"
                      >
                        <Plus size={11} />10
                      </button>
                      <button
                        type="button"
                        onClick={() => { setSelected(row); setError(""); }}
                        className="px-3.5 py-1.5 rounded-full border border-white/20 hover:border-red-600 hover:bg-red-600 text-xs font-semibold cursor-pointer transition-colors"
                      >
                        Adjust
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[700px]">
            <thead className="border-b border-white/10 text-[11px] font-mono uppercase text-white/45">
              <tr>
                <th className="p-4">Date</th>
                <th className="p-4">Product</th>
                <th className="p-4">Type</th>
                <th className="p-4">Prev → New</th>
                <th className="p-4">Reason</th>
                <th className="p-4">By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {transactions.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-white/45">No stock transactions yet.</td></tr>
              ) : transactions.map((tx) => (
                <tr key={tx.id}>
                  <td className="p-4 text-xs text-white/55 font-mono">
                    {new Date(tx.created_at).toLocaleString()}
                  </td>
                  <td className="p-4">
                    <p className="font-semibold">{tx.product?.name}</p>
                    {tx.variant && <p className="text-xs text-white/45">{tx.variant.label}</p>}
                  </td>
                  <td className="p-4 text-xs font-mono uppercase text-red-400">{tx.type.replace(/_/g, " ")}</td>
                  <td className="p-4 font-mono text-xs">{tx.previous_quantity} → <span className="text-white font-bold">{tx.new_quantity}</span></td>
                  <td className="p-4 text-xs text-white/65">{tx.reason || "—"}</td>
                  <td className="p-4 text-xs text-white/55">{tx.user?.name || "System"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0e0e0e] border border-white/15 rounded-3xl p-6 space-y-5">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <div>
                <h2 className="text-lg font-bold">Adjust Stock</h2>
                <p className="text-xs text-white/50">{selected.product_name} {selected.variant_label ? `— ${selected.variant_label}` : ""}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <p className="text-xs font-mono text-white/65">
              Physical: <span className="text-white font-bold">{selected.stock_quantity}</span> · Reserved: <span className="text-amber-400">{selected.reserved_quantity}</span>
            </p>
            <form onSubmit={handleAdjust} className="space-y-4">
              <select value={adj.type} onChange={(e) => setAdj((p) => ({ ...p, type: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm">
                <option value="restock">Add New Stock (Restock)</option>
                <option value="manual_add">Manual Add</option>
                <option value="manual_reduce">Manual Reduce</option>
                <option value="damaged">Damaged Product</option>
                <option value="expired">Expired Product</option>
                <option value="return_restore">Customer Return Restore</option>
                <option value="correction">Set Exact Quantity (Correction)</option>
              </select>
              <input required type="number" min="0" placeholder={adj.type === "correction" ? "New exact quantity" : "Quantity"} value={adj.quantity} onChange={(e) => setAdj((p) => ({ ...p, quantity: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
              <input placeholder="Reason / note (optional)" value={adj.reason} onChange={(e) => setAdj((p) => ({ ...p, reason: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
              {error && <p className="text-xs text-red-400">{error}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSelected(null)} className="px-5 py-2 rounded-full border border-white/15 text-xs cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving} className="px-6 py-2 rounded-full bg-red-600 text-white text-xs font-bold cursor-pointer">
                  {saving ? "Saving..." : "Save Adjustment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
