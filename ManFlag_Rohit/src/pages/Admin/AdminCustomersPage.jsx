import React, { useState } from "react";
import { ChevronRight, MessageCircle, Phone } from "lucide-react";
import { fetchAdminCustomer, fetchAdminCustomers, updateAdminCustomer } from "../../api/adminApi";
import { formatINR } from "../../api/shopApi";
import { itemsSummary, OrderPanel } from "../../components/Admin/orders";
import { Button, ListState, Modal, PageHeader, Pager, SearchInput, StatusBadge, Tabs, TextField } from "../../components/Admin/ui";
import { useFeedback } from "../../context/AdminFeedbackContext";
import { useAdminData } from "../../hooks/useAdminData";
import { errorText, formatWhen, INQUIRY_STATUS, ORDER_STATUS, whatsappLink } from "../../lib/orders";

const reminder = (c) =>
  Number(c.total_due) > 0
    ? `Hi ${c.name}, this is ManFlag Fitness. A gentle reminder: ${formatINR(c.total_due)} is pending for your purchase. Thank you!`
    : `Hi ${c.name}, this is ManFlag Fitness. `;

function CustomerDetails({ customer, onSaved, onOpenOrder }) {
  const { notify, fail } = useFeedback();
  const [form, setForm] = useState({ name: customer.name, email: customer.email || "", notes: customer.notes || "" });
  const [busy, setBusy] = useState(false);
  const bind = (name) => ({ value: form[name], onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })) });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await updateAdminCustomer(customer.id, form);
      notify("Customer saved");
      onSaved();
    } catch (err) {
      fail(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <Button as="a" variant="secondary" icon={Phone} href={`tel:${customer.phone}`} className="flex-1">Call</Button>
        <Button as="a" variant="secondary" icon={MessageCircle} href={whatsappLink(customer.phone, reminder(customer))} target="_blank" rel="noreferrer" className="flex-1">
          {customer.total_due > 0 ? "Send reminder" : "WhatsApp"}
        </Button>
      </div>

      {customer.total_due > 0 && (
        <p className="rounded-xl border border-amber-400/40 bg-amber-400/[0.06] px-4 py-3 text-sm font-semibold text-amber-200">{formatINR(customer.total_due)} to collect. Open the order to record a payment.</p>
      )}

      <section>
        <h3 className="font-bold mb-1">Orders</h3>
        {customer.orders.length === 0 ? <p className="text-sm text-white/55">No orders yet.</p> : (
          <ul className="divide-y divide-white/10">
            {customer.orders.map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => onOpenOrder(o.id)} className="w-full py-3 flex items-center gap-3 text-left text-sm cursor-pointer hover:text-red-300">
                  <span className="flex-1 min-w-0">
                    <span className="block font-medium truncate">{itemsSummary(o)}</span>
                    <span className="block text-xs text-white/50 mt-0.5">{formatWhen(o.created_at)}</span>
                  </span>
                  <StatusBadge map={ORDER_STATUS} value={o.order_status} />
                  <span className="font-bold tabular-nums">{formatINR(o.total_amount)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {customer.inquiries.length > 0 && (
        <section>
          <h3 className="font-bold mb-1">Questions asked</h3>
          <ul className="divide-y divide-white/10 text-sm">
            {customer.inquiries.map((q) => (
              <li key={q.id} className="py-3">
                <p className="flex justify-between gap-3 font-medium">{q.product_name}<StatusBadge map={INQUIRY_STATUS} value={q.status} /></p>
                <p className="text-white/65 mt-1">{q.message}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <form onSubmit={save} className="space-y-4 border-t border-white/10 pt-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <TextField label="Name" required {...bind("name")} />
          <TextField label="Email (optional)" type="email" {...bind("email")} />
        </div>
        <TextField label="Private notes" multiline rows={2} placeholder="Only you can see this" {...bind("notes")} />
        <Button type="submit" variant="secondary" busy={busy}>Save details</Button>
      </form>
    </div>
  );
}

function CustomerModal({ id, onClose, onChanged }) {
  const { data, error, loading, reload } = useAdminData(() => fetchAdminCustomer(id).then((r) => r.data), id);
  const [orderId, setOrderId] = useState(null);
  const refresh = () => {
    reload();
    onChanged();
  };
  if (orderId) return <OrderPanel orderId={orderId} onClose={() => { setOrderId(null); refresh(); }} />;
  return (
    <Modal title={data?.name || "Customer"} subtitle={data?.phone} onClose={onClose}>
      <ListState loading={loading} error={error} onRetry={reload}>
        {data && <CustomerDetails customer={data} onSaved={refresh} onOpenOrder={setOrderId} />}
      </ListState>
    </Modal>
  );
}

export default function AdminCustomersPage() {
  const [view, setView] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const params = { page, search, ...(view === "due" ? { has_due: 1 } : {}) };
  const { data, error, loading, reload } = useAdminData(() => fetchAdminCustomers(params), JSON.stringify(params), { delay: search ? 250 : 0 });
  const stats = data?.stats || {};
  const list = data?.data?.data || [];

  return (
    <div className="space-y-4">
      <PageHeader title="Customers" text={data ? `${stats.repeat} of ${stats.total} have bought more than once` : undefined} />
      <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search name or mobile" />
      <Tabs label="Show" value={view} onChange={(v) => { setView(v); setPage(1); }} options={[["all", "All", stats.total], ["due", "Payment due", stats.with_due]]} />
      {view === "due" && stats.total_due > 0 && <p className="text-sm text-amber-300 font-semibold">{formatINR(stats.total_due)} to collect in total</p>}

      <ListState
        loading={loading}
        error={error}
        onRetry={reload}
        empty={list.length === 0 && (search ? { title: "No matching customers" } : view === "due" ? { title: "No payments due", text: "Everyone has paid." } : { title: "No customers yet", text: "They are saved automatically with their first order." })}
      >
        <ul className="space-y-2">
          {list.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => setOpenId(c.id)} className="w-full rounded-2xl border border-white/10 hover:border-white/25 bg-[#0e0e0e] p-4 flex items-center gap-4 text-left cursor-pointer">
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold truncate">{c.name}</span>
                  <span className="block text-sm text-white/55">{c.phone}</span>
                  <span className="block text-xs text-white/45 mt-1">{c.orders_count} order{c.orders_count === 1 ? "" : "s"}{c.last_order_date ? `, last ${formatWhen(c.last_order_date.replace(" ", "T")).split(",")[0]}` : ""}</span>
                </span>
                <span className="text-right">
                  <span className="block font-bold tabular-nums">{formatINR(c.total_purchase_value || 0)}</span>
                  {Number(c.total_due) > 0 ? <span className="block text-xs text-amber-300 mt-0.5">{formatINR(c.total_due)} due</span> : <span className="block text-xs text-white/45 mt-0.5">bought</span>}
                </span>
                <ChevronRight size={18} className="text-white/35 shrink-0" />
              </button>
            </li>
          ))}
        </ul>
        <Pager page={data?.data} onPage={setPage} />
      </ListState>

      {openId && <CustomerModal key={openId} id={openId} onClose={() => setOpenId(null)} onChanged={reload} />}
    </div>
  );
}
