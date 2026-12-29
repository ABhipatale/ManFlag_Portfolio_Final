import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { X, Printer, Plus, Phone, ArrowRight } from "lucide-react";
import {
  createAdminOrder,
  fetchAdminOrder,
  fetchAdminOrders,
  fetchAdminProducts,
  recordOrderPayment,
  updateOrderStatus,
} from "../../api/adminApi";
import { formatINR } from "../../api/shopApi";
import { triggerAdminRefresh } from "../../components/Admin/AdminLayout";

const nextStatusMap = {
  pending_confirmation: { to: "confirmed", label: "Confirm Order" },
  confirmed: { to: "ready_for_pickup", label: "Mark Ready for Pickup" },
  ready_for_pickup: { to: "completed", label: "Mark Completed" },
};

export default function AdminOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") || "");
  const [activeOrder, setActiveOrder] = useState(null);
  const [note, setNote] = useState("");
  const [restoreStock, setRestoreStock] = useState(false);
  const [payment, setPayment] = useState({ amount: "", method: "cash", reference: "" });
  const [feedback, setFeedback] = useState("");
  const [toast, setToast] = useState("");

  // Walk-in Order creation modal
  const [newOpen, setNewOpen] = useState(false);
  const [newOrder, setNewOrder] = useState({
    customer_name: "",
    customer_phone: "",
    customer_note: "",
    product_id: "",
    product_variant_id: "",
    quantity: 1,
  });
  const [newError, setNewError] = useState("");
  const [creating, setCreating] = useState(false);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const load = () => {
    fetchAdminOrders({ search, order_status: statusFilter, per_page: 50 }).then((res) =>
      setOrders(res.data?.data || [])
    );
  };

  useEffect(() => {
    fetchAdminProducts({ per_page: 100 }).then((res) =>
      setProducts((res.data?.data || []).filter((p) => p.is_active))
    );
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [search, statusFilter]);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setNewOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams]);

  const openOrder = async (id) => {
    const res = await fetchAdminOrder(id);
    setActiveOrder(res.data);
    setPayment({
      amount: Math.max(0, Number(res.data.total_amount) - Number(res.data.paid_amount)) || "",
      method: "cash",
      reference: "",
    });
    setNote("");
    setRestoreStock(false);
    setFeedback("");
  };

  const handleStatus = async (status) => {
    try {
      const res = await updateOrderStatus(activeOrder.id, {
        order_status: status,
        note: note || undefined,
        restore_stock: status === "cancelled" ? restoreStock : false,
      });
      setActiveOrder(res.data);
      const msg = `Order marked ${status.replace(/_/g, " ")}.`;
      setFeedback(msg);
      notify(msg);
      load();
      triggerAdminRefresh();
    } catch (err) {
      setFeedback(err?.message || "Failed to update status.");
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    try {
      const res = await recordOrderPayment(activeOrder.id, {
        amount: Number(payment.amount),
        method: payment.method,
        reference: payment.reference || undefined,
      });
      setActiveOrder(res.data);
      setPayment({ amount: "", method: "cash", reference: "" });
      setFeedback("Payment recorded.");
      notify("Payment saved.");
      load();
      triggerAdminRefresh();
    } catch (err) {
      setFeedback(err?.message || "Failed to record payment.");
    }
  };

  const selectedProduct = products.find((p) => String(p.id) === String(newOrder.product_id));

  const handleCreateWalkIn = async (e) => {
    e.preventDefault();
    setCreating(true);
    setNewError("");
    try {
      const res = await createAdminOrder({
        customer_name: newOrder.customer_name,
        customer_phone: newOrder.customer_phone,
        customer_note: newOrder.customer_note || undefined,
        items: [
          {
            product_id: Number(newOrder.product_id),
            product_variant_id: newOrder.product_variant_id
              ? Number(newOrder.product_variant_id)
              : null,
            quantity: Number(newOrder.quantity),
          },
        ],
      });
      setNewOpen(false);
      setNewOrder({ customer_name: "", customer_phone: "", customer_note: "", product_id: "", product_variant_id: "", quantity: 1 });
      notify(`Order ${res.data.order_number} created!`);
      load();
      triggerAdminRefresh();
      openOrder(res.data.id);
    } catch (err) {
      const first = err?.errors ? Object.values(err.errors).flat()[0] : null;
      setNewError(first || err?.message || "Could not create order.");
    } finally {
      setCreating(false);
    }
  };

  const nextStep = activeOrder ? nextStatusMap[activeOrder.order_status] : null;

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-6 right-6 z-[120] bg-emerald-600 text-white text-xs font-bold uppercase tracking-wider px-5 py-3 rounded-full shadow-2xl print:hidden">
          {toast}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Orders</h1>
          <p className="text-sm text-white/50">Manage pickup queue, create walk-in orders, and record payments.</p>
        </div>
        <button
          type="button"
          onClick={() => setNewOpen(true)}
          className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.16em] cursor-pointer"
        >
          <Plus size={15} /> New Walk-In Order
        </button>
      </div>

      {/* STATUS TABS */}
      <div className="flex flex-wrap gap-2 print:hidden">
        {[
          ["", "All"],
          ["pending_confirmation", "Pending"],
          ["confirmed", "Confirmed"],
          ["ready_for_pickup", "Ready"],
          ["completed", "Completed"],
          ["cancelled", "Cancelled"],
        ].map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setStatusFilter(k)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
              statusFilter === k
                ? "bg-red-600 border-red-600 text-white"
                : "border-white/15 text-white/65 hover:border-white/40"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search Order ID, customer name, or mobile..."
        className="w-full max-w-md bg-[#0e0e0e] border border-white/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-red-600 print:hidden"
      />

      <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] overflow-x-auto print:hidden">
        <table className="w-full text-sm text-left min-w-[820px]">
          <thead className="border-b border-white/10 text-[11px] font-mono uppercase text-white/45">
            <tr>
              <th className="p-4">Order ID</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Items</th>
              <th className="p-4">Total</th>
              <th className="p-4">Payment</th>
              <th className="p-4">Status</th>
              <th className="p-4">Date</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {orders.length === 0 ? (
              <tr><td colSpan={8} className="p-8 text-center text-white/45">No orders found.</td></tr>
            ) : orders.map((o) => (
              <tr key={o.id} className="hover:bg-white/[0.02]">
                <td className="p-4 font-mono text-xs text-red-400">{o.order_number}</td>
                <td className="p-4">
                  <p className="font-semibold">{o.customer_name}</p>
                  <p className="text-xs text-white/50">{o.customer_phone}</p>
                </td>
                <td className="p-4">{o.items_count}</td>
                <td className="p-4 font-bold">{formatINR(o.total_amount)}</td>
                <td className="p-4">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-mono uppercase ${
                    o.payment_status === "paid" ? "bg-emerald-500/20 text-emerald-400" :
                    o.payment_status === "partially_paid" ? "bg-amber-500/20 text-amber-400" :
                    "bg-white/10 text-white/60"
                  }`}>
                    {o.payment_status.replace(/_/g, " ")}
                  </span>
                </td>
                <td className="p-4">
                  <span className="text-xs uppercase font-mono text-white/80">
                    {o.order_status.replace(/_/g, " ")}
                  </span>
                </td>
                <td className="p-4 text-xs text-white/50">{new Date(o.created_at).toLocaleDateString()}</td>
                <td className="p-4 text-right whitespace-nowrap space-x-2">
                  <a
                    href={`tel:${o.customer_phone}`}
                    className="inline-flex p-2 rounded-lg border border-white/15 hover:border-emerald-500 hover:text-emerald-400 text-white/65"
                    title="Call Customer"
                  >
                    <Phone size={13} />
                  </a>
                  <button
                    type="button"
                    onClick={() => openOrder(o.id)}
                    className="px-4 py-1.5 rounded-full border border-white/20 hover:border-red-600 text-xs font-semibold cursor-pointer"
                  >
                    Manage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ORDER DETAIL MODAL */}
      {activeOrder && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-[#0e0e0e] border border-white/15 rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-mono text-red-500">{activeOrder.order_number}</p>
                <h2 className="text-2xl font-bold mt-0.5">{activeOrder.customer_name}</h2>
                <div className="flex items-center gap-3 text-xs text-white/55 mt-1">
                  <a href={`tel:${activeOrder.customer_phone}`} className="hover:text-emerald-400 inline-flex items-center gap-1">
                    <Phone size={12} /> {activeOrder.customer_phone}
                  </a>
                  {activeOrder.customer_email && <span>· {activeOrder.customer_email}</span>}
                </div>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button type="button" onClick={() => window.print()} className="p-2 rounded-lg border border-white/15 hover:border-white cursor-pointer" title="Print Receipt">
                  <Printer size={16} />
                </button>
                <button type="button" onClick={() => setActiveOrder(null)} className="p-2 cursor-pointer"><X size={20} /></button>
              </div>
            </div>

            {feedback && (
              <p className="text-xs bg-white/10 border border-white/15 rounded-xl px-4 py-2.5 text-emerald-400 print:hidden">
                {feedback}
              </p>
            )}

            {/* ITEMS */}
            <div className="rounded-2xl border border-white/10 bg-black p-4 space-y-2 text-sm">
              {activeOrder.items?.map((it) => (
                <div key={it.id} className="flex justify-between py-1.5 border-b last:border-0 border-white/10">
                  <div>
                    <p className="font-semibold">{it.product_name} {it.variant_label ? `(${it.variant_label})` : ""}</p>
                    <p className="text-xs text-white/45 font-mono">{it.product_sku} · {formatINR(it.unit_price)} × {it.quantity}</p>
                  </div>
                  <p className="font-bold">{formatINR(it.line_total)}</p>
                </div>
              ))}
              <div className="pt-2 flex justify-between text-base font-extrabold">
                <span>Total</span>
                <span>{formatINR(activeOrder.total_amount)}</span>
              </div>
              <div className="flex justify-between text-xs text-white/60">
                <span>Paid: {formatINR(activeOrder.paid_amount)}</span>
                <span className="text-amber-400">Due: {formatINR(Math.max(0, Number(activeOrder.total_amount) - Number(activeOrder.paid_amount)))}</span>
              </div>
            </div>

            {/* SMART WORKFLOW */}
            <div className="space-y-3 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-white/55">
                  Status: <span className="text-white font-bold">{activeOrder.order_status.replace(/_/g, " ")}</span> · Stock: {activeOrder.stock_state}
                </p>
                {nextStep && (
                  <button
                    type="button"
                    onClick={() => handleStatus(nextStep.to)}
                    className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    <span>{nextStep.label}</span>
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>

              <input placeholder="Note / cancellation reason (optional)" value={note} onChange={(e) => setNote(e.target.value)} className="w-full bg-black border border-white/15 rounded-xl px-4 py-2.5 text-xs outline-none" />
              {activeOrder.order_status !== "cancelled" && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs text-white/55">
                    <input type="checkbox" checked={restoreStock} onChange={(e) => setRestoreStock(e.target.checked)} className="accent-red-600" />
                    Restore stock if cancelling a confirmed order
                  </label>
                  <button
                    type="button"
                    onClick={() => handleStatus("cancelled")}
                    className="px-4 py-1.5 rounded-full border border-red-600/50 text-red-400 hover:bg-red-600 hover:text-white text-xs font-bold uppercase cursor-pointer"
                  >
                    Cancel Order
                  </button>
                </div>
              )}
            </div>

            {/* RECORD PAYMENT */}
            <form onSubmit={handlePayment} className="rounded-2xl border border-white/10 bg-black p-4 space-y-3 print:hidden">
              <p className="text-xs font-bold uppercase tracking-wider">Record Payment</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input required type="number" step="0.01" min="0.01" placeholder="Amount (₹)" value={payment.amount} onChange={(e) => setPayment((p) => ({ ...p, amount: e.target.value }))} className="bg-[#0e0e0e] border border-white/15 rounded-xl px-3 py-2 text-xs" />
                <select value={payment.method} onChange={(e) => setPayment((p) => ({ ...p, method: e.target.value }))} className="bg-[#0e0e0e] border border-white/15 rounded-xl px-3 py-2 text-xs">
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                  <option value="other">Other</option>
                </select>
                <input placeholder="Reference (optional)" value={payment.reference} onChange={(e) => setPayment((p) => ({ ...p, reference: e.target.value }))} className="bg-[#0e0e0e] border border-white/15 rounded-xl px-3 py-2 text-xs" />
              </div>
              <button type="submit" className="px-6 py-2 rounded-full bg-red-600 text-white text-xs font-bold uppercase tracking-wider cursor-pointer">
                Save Payment
              </button>

              {activeOrder.payments?.length > 0 && (
                <div className="pt-3 border-t border-white/10 space-y-1 text-xs text-white/60">
                  {activeOrder.payments.map((pay) => (
                    <div key={pay.id} className="flex justify-between font-mono">
                      <span>{pay.method.toUpperCase()} {pay.reference ? `(${pay.reference})` : ""}</span>
                      <span className="text-emerald-400">+{formatINR(pay.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* NEW WALK-IN ORDER MODAL */}
      {newOpen && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#0e0e0e] border border-white/15 rounded-3xl p-6 space-y-5">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold">New Walk-In / Phone Order</h2>
              <button type="button" onClick={() => setNewOpen(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateWalkIn} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input required placeholder="Customer Name" value={newOrder.customer_name} onChange={(e) => setNewOrder((p) => ({ ...p, customer_name: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
                <input required placeholder="Mobile Number" value={newOrder.customer_phone} onChange={(e) => setNewOrder((p) => ({ ...p, customer_phone: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
              </div>

              <select required value={newOrder.product_id} onChange={(e) => setNewOrder((p) => ({ ...p, product_id: e.target.value, product_variant_id: "" }))} className="w-full bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm">
                <option value="">Select Product...</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} ({formatINR(p.selling_price)} · {p.available_stock} left)</option>
                ))}
              </select>

              {selectedProduct?.has_variants && selectedProduct?.variants?.length > 0 && (
                <select required value={newOrder.product_variant_id} onChange={(e) => setNewOrder((p) => ({ ...p, product_variant_id: e.target.value }))} className="w-full bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm">
                  <option value="">Select Variant...</option>
                  {selectedProduct.variants.map((v) => (
                    <option key={v.id} value={v.id}>{v.label} ({formatINR(v.selling_price)} · {v.available_stock} left)</option>
                  ))}
                </select>
              )}

              <div className="grid grid-cols-3 gap-3">
                <input required type="number" min="1" value={newOrder.quantity} onChange={(e) => setNewOrder((p) => ({ ...p, quantity: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" placeholder="Qty" />
                <input value={newOrder.customer_note} onChange={(e) => setNewOrder((p) => ({ ...p, customer_note: e.target.value }))} className="col-span-2 bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" placeholder="Note (optional)" />
              </div>

              {newError && <p className="text-xs text-red-400">{newError}</p>}

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setNewOpen(false)} className="px-5 py-2 rounded-full border border-white/15 text-xs cursor-pointer">Cancel</button>
                <button type="submit" disabled={creating} className="px-6 py-2 rounded-full bg-red-600 text-white text-xs font-bold cursor-pointer">
                  {creating ? "Creating..." : "Create Order"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
