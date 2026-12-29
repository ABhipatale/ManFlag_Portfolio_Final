import React, { useEffect, useState } from "react";
import { X, Phone, Mail } from "lucide-react";
import { fetchAdminCustomer, fetchAdminCustomers } from "../../api/adminApi";
import { formatINR } from "../../api/shopApi";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchAdminCustomers({ search }).then((res) => setCustomers(res.data?.data || []));
    }, 200);
    return () => clearTimeout(t);
  }, [search]);

  const openCustomer = async (id) => {
    const res = await fetchAdminCustomer(id);
    setDetail(res.data);
  };

  const repeatCount = customers.filter((c) => Number(c.orders_count) > 1).length;
  const totalValue = customers.reduce((s, c) => s + Number(c.total_purchase_value || 0), 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Customers</h1>
        <p className="text-sm text-white/50">Track repeat buyers, orders, and inquiries by mobile number.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-white/10 bg-[#0e0e0e] p-4">
          <p className="text-[11px] text-white/50">Total Customers</p>
          <p className="text-xl font-extrabold mt-1">{customers.length}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0e0e0e] p-4">
          <p className="text-[11px] text-white/50">Repeat Buyers</p>
          <p className="text-xl font-extrabold text-red-400 mt-1">{repeatCount}</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0e0e0e] p-4">
          <p className="text-[11px] text-white/50">Completed Sales Value</p>
          <p className="text-xl font-extrabold text-emerald-400 mt-1">{formatINR(totalValue)}</p>
        </div>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search customer name, phone, or email..."
        className="w-full max-w-md bg-[#0e0e0e] border border-white/15 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-red-600"
      />

      <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[700px]">
          <thead className="border-b border-white/10 text-[11px] font-mono uppercase text-white/45">
            <tr>
              <th className="p-4">Name</th>
              <th className="p-4">Mobile</th>
              <th className="p-4">Orders</th>
              <th className="p-4">Completed</th>
              <th className="p-4">Total Value</th>
              <th className="p-4">Last Order</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {customers.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-white/45">No customers yet.</td></tr>
            ) : customers.map((c) => (
              <tr key={c.id} className="hover:bg-white/[0.02]">
                <td className="p-4 font-semibold">{c.name}</td>
                <td className="p-4 font-mono text-xs">{c.phone}</td>
                <td className="p-4">{c.orders_count}</td>
                <td className="p-4">{c.completed_orders_count}</td>
                <td className="p-4 font-bold">{formatINR(c.total_purchase_value || 0)}</td>
                <td className="p-4 text-xs text-white/55">
                  {c.last_order_date ? new Date(c.last_order_date).toLocaleDateString() : "—"}
                </td>
                <td className="p-4 text-right whitespace-nowrap space-x-2">
                  <a href={`tel:${c.phone}`} className="inline-flex p-2 rounded-lg border border-white/15 hover:border-emerald-500 hover:text-emerald-400 text-white/65" title="Call">
                    <Phone size={13} />
                  </a>
                  {c.email && (
                    <a href={`mailto:${c.email}`} className="inline-flex p-2 rounded-lg border border-white/15 hover:border-white text-white/65" title="Email">
                      <Mail size={13} />
                    </a>
                  )}
                  <button type="button" onClick={() => openCustomer(c.id)} className="px-4 py-1.5 rounded-full border border-white/20 hover:border-red-600 text-xs cursor-pointer">
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detail && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-[#0e0e0e] border border-white/15 rounded-3xl p-6 space-y-5">
            <div className="flex justify-between items-start border-b border-white/10 pb-3">
              <div>
                <h2 className="text-xl font-bold">{detail.name}</h2>
                <div className="flex items-center gap-3 text-xs text-white/55 mt-1">
                  <a href={`tel:${detail.phone}`} className="hover:text-emerald-400 inline-flex items-center gap-1"><Phone size={12} /> {detail.phone}</a>
                  {detail.email && <a href={`mailto:${detail.email}`} className="hover:text-white inline-flex items-center gap-1"><Mail size={12} /> {detail.email}</a>}
                </div>
              </div>
              <button type="button" onClick={() => setDetail(null)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <div>
              <h3 className="text-xs font-mono uppercase text-red-500 mb-2">Order History ({detail.orders?.length || 0})</h3>
              <div className="divide-y divide-white/10 text-sm">
                {(detail.orders || []).length === 0 ? (
                  <p className="text-xs text-white/45 py-2">No orders.</p>
                ) : detail.orders.map((o) => (
                  <div key={o.id} className="py-2.5 flex justify-between">
                    <span className="font-mono text-xs">{o.order_number} · {o.order_status.replace(/_/g, " ")}</span>
                    <span className="font-bold">{formatINR(o.total_amount)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-xs font-mono uppercase text-red-500 mb-2">Inquiries ({detail.inquiries?.length || 0})</h3>
              <div className="divide-y divide-white/10 text-xs text-white/75">
                {(detail.inquiries || []).length === 0 ? (
                  <p className="text-white/45 py-2">No inquiries.</p>
                ) : detail.inquiries.map((inq) => (
                  <div key={inq.id} className="py-2">
                    <p className="font-semibold text-white">{inq.product_name} ({inq.status})</p>
                    <p>{inq.message}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
