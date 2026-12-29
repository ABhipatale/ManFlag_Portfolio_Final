import React, { useEffect, useState } from "react";
import { X, Printer } from "lucide-react";
import {
  fetchAdminOrder,
  fetchAdminOrders,
  recordOrderPayment,
  updateOrderStatus,
} from "../../api/adminApi";
import { formatINR } from "../../api/shopApi";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [activeOrder, setActiveOrder] = useState(null);
  const [note, setNote] = useState("");
  const [restoreStock, setRestoreStock] = useState(false);
  const [payment, setPayment] = useState({ amount: "", method: "cash", reference: "" });
  const [feedback, setFeedback] = useState("");

  const load = () => {
    fetchAdminOrders({ search, order_status: statusFilter, per_page: 50 }).then((res) =>
      setOrders(res.data?.data || [])
    );
  };

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [search, statusFilter]);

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
      setFeedback(`Order marked ${status.replace(/_/g, " ")}.`);
      load();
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
      load();
    } catch (err) {
      setFeedback(err?.message || "Failed to record payment.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Orders</h1>
        <p className="text-sm text-white/50">Confirm pickup orders, manage stock deduction, and record payments.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search Order ID, customer, or phone..."
          className="flex-1 bg-[#0e0e0e] border border-white/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-red-600"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-[#0e0e0e] border border-white/15 rounded-xl px-4 py-2.5 text-sm outline-none"
        >
          <option value="">All Statuses</option>
          <option value="pending_confirmation">Pending Confirmation</option>
          <option value="confirmed">Confirmed</option>
          <option value="ready_for_pickup">Ready for Pickup</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[780px]">
          <thead className="border-b border-white/10 text-[11px] font-mono uppercase text-white/45">
            <tr>
              <th className="p-4">Order ID</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Items</th>
              <th className="p-4">Total</th>
              <th className="p-4">Payment</th>
              <th className="p-4">Status</th>
              <th className="p-4">Date</th>
              <th className="p-4 text-right">Action</th>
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
                <td className="p-4 text-right">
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

      {activeOrder && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-[#0e0e0e] border border-white/15 rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-mono text-red-500">{activeOrder.order_number}</p>
                <h2 className="text-2xl font-bold mt-0.5">{activeOrder.customer_name}</h2>
                <p className="text-xs text-white/55">{activeOrder.customer_phone} {activeOrder.customer_email ? `· ${activeOrder.customer_email}` : ""}</p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => window.print()} className="p-2 rounded-lg border border-white/15 hover:border-white cursor-pointer" title="Print Receipt">
                  <Printer size={16} />
                </button>
                <button type="button" onClick={() => setActiveOrder(null)} className="p-2 cursor-pointer"><X size={20} /></button>
              </div>
            </div>

            {feedback && (
              <p className="text-xs bg-white/10 border border-white/15 rounded-xl px-4 py-2.5 text-emerald-400">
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
                <span>Due: {formatINR(Math.max(0, Number(activeOrder.total_amount) - Number(activeOrder.paid_amount)))}</span>
              </div>
            </div>

            {/* STATUS CONTROLS */}
            <div className="space-y-3">
              <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/50">
                Order Status: <span className="text-white">{activeOrder.order_status.replace(/_/g, " ")}</span> · Stock: {activeOrder.stock_state}
              </p>
              <input placeholder="Note / cancellation reason (optional)" value={note} onChange={(e) => setNote(e.target.value)} className="w-full bg-black border border-white/15 rounded-xl px-4 py-2.5 text-xs outline-none" />
              <label className="inline-flex items-center gap-2 text-xs text-white/60">
                <input type="checkbox" checked={restoreStock} onChange={(e) => setRestoreStock(e.target.checked)} className="accent-red-600" />
                If cancelling an already-deducted order, restore stock back to inventory
              </label>
              <div className="flex flex-wrap gap-2">
                {["confirmed", "ready_for_pickup", "completed", "cancelled"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStatus(st)}
                    className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer ${
                      st === "cancelled"
                        ? "border border-red-600/50 text-red-400 hover:bg-red-600 hover:text-white"
                        : st === "completed"
                        ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                        : "bg-white/10 hover:bg-red-600 text-white"
                    }`}
                  >
                    Mark {st.replace(/_/g, " ")}
                  </button>
                ))}
              </div>
            </div>

            {/* RECORD PAYMENT */}
            <form onSubmit={handlePayment} className="rounded-2xl border border-white/10 bg-black p-4 space-y-3">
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
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
