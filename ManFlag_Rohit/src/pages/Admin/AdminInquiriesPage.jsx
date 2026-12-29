import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  convertInquiryToOrder,
  fetchAdminInquiries,
  fetchAdminProducts,
  updateAdminInquiry,
} from "../../api/adminApi";

export default function AdminInquiriesPage() {
  const [inquiries, setInquiries] = useState([]);
  const [products, setProducts] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [active, setActive] = useState(null);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("new");
  const [conv, setConv] = useState({ product_id: "", quantity: 1 });
  const [feedback, setFeedback] = useState("");

  const load = () => {
    fetchAdminInquiries({ status: statusFilter }).then((res) =>
      setInquiries(res.data?.data || [])
    );
  };

  useEffect(load, [statusFilter]);
  useEffect(() => {
    fetchAdminProducts({ per_page: 100 }).then((res) => setProducts(res.data?.data || []));
  }, []);

  const openInquiry = (inq) => {
    setActive(inq);
    setNote(inq.internal_note || "");
    setStatus(inq.status);
    setConv({ product_id: inq.product_id || products[0]?.id || "", quantity: 1 });
    setFeedback("");
  };

  const handleUpdate = async () => {
    const res = await updateAdminInquiry(active.id, { status, internal_note: note });
    setActive(res.data);
    setFeedback("Inquiry updated.");
    load();
  };

  const handleConvert = async (e) => {
    e.preventDefault();
    try {
      const res = await convertInquiryToOrder(active.id, {
        items: [
          {
            product_id: Number(conv.product_id),
            product_variant_id: active.product_variant_id || null,
            quantity: Number(conv.quantity),
          },
        ],
      });
      setFeedback(`Converted to Order ${res.data.order_number}!`);
      setActive((p) => ({ ...p, status: "converted", converted_order_id: res.data.id }));
      load();
    } catch (err) {
      setFeedback(err?.message || "Could not convert inquiry.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Inquiries</h1>
          <p className="text-sm text-white/50">Follow up on product questions and convert leads to orders.</p>
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-[#0e0e0e] border border-white/15 rounded-xl px-4 py-2.5 text-sm">
          <option value="">All Statuses</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="interested">Interested</option>
          <option value="converted">Converted</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[740px]">
          <thead className="border-b border-white/10 text-[11px] font-mono uppercase text-white/45">
            <tr>
              <th className="p-4">Inquiry ID</th>
              <th className="p-4">Customer</th>
              <th className="p-4">Product</th>
              <th className="p-4">Message</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {inquiries.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-white/45">No inquiries found.</td></tr>
            ) : inquiries.map((inq) => (
              <tr key={inq.id} className="hover:bg-white/[0.02]">
                <td className="p-4 font-mono text-xs text-red-400">{inq.inquiry_number}</td>
                <td className="p-4">
                  <p className="font-semibold">{inq.customer_name}</p>
                  <p className="text-xs text-white/50">{inq.customer_phone}</p>
                </td>
                <td className="p-4">{inq.product_name}</td>
                <td className="p-4 max-w-xs truncate text-white/65">{inq.message}</td>
                <td className="p-4">
                  <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded-full bg-white/10 text-white/80">
                    {inq.status}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <button type="button" onClick={() => openInquiry(inq)} className="px-4 py-1.5 rounded-full border border-white/20 hover:border-red-600 text-xs cursor-pointer">
                    Manage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {active && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#0e0e0e] border border-white/15 rounded-3xl p-6 space-y-5">
            <div className="flex justify-between items-start border-b border-white/10 pb-3">
              <div>
                <p className="text-xs font-mono text-red-500">{active.inquiry_number}</p>
                <h2 className="text-xl font-bold">{active.customer_name}</h2>
                <p className="text-xs text-white/55">{active.customer_phone} · {active.product_name}</p>
              </div>
              <button type="button" onClick={() => setActive(null)} className="cursor-pointer"><X size={18} /></button>
            </div>

            <p className="text-sm text-white/80 bg-black border border-white/10 rounded-xl p-4">
              {active.message}
            </p>

            {feedback && <p className="text-xs text-emerald-400">{feedback}</p>}

            <div className="space-y-3">
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm">
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="interested">Interested</option>
                <option value="converted">Converted</option>
                <option value="closed">Closed</option>
              </select>
              <textarea rows={2} placeholder="Internal note..." value={note} onChange={(e) => setNote(e.target.value)} className="w-full bg-black border border-white/15 rounded-xl px-4 py-2.5 text-sm" />
              <button type="button" onClick={handleUpdate} className="px-6 py-2 rounded-full bg-white text-black hover:bg-red-600 hover:text-white text-xs font-bold uppercase cursor-pointer">
                Save Status
              </button>
            </div>

            {!active.converted_order_id && (
              <form onSubmit={handleConvert} className="pt-4 border-t border-white/10 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-red-500">Convert to Pickup Order</p>
                <div className="grid grid-cols-3 gap-2">
                  <select required value={conv.product_id} onChange={(e) => setConv((p) => ({ ...p, product_id: e.target.value }))} className="col-span-2 bg-black border border-white/15 rounded-xl px-3 py-2 text-xs">
                    <option value="">Select Product</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <input required type="number" min="1" value={conv.quantity} onChange={(e) => setConv((p) => ({ ...p, quantity: e.target.value }))} className="bg-black border border-white/15 rounded-xl px-3 py-2 text-xs" />
                </div>
                <button type="submit" className="px-6 py-2 rounded-full bg-red-600 text-white text-xs font-bold uppercase cursor-pointer">
                  Create Order From Inquiry
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
