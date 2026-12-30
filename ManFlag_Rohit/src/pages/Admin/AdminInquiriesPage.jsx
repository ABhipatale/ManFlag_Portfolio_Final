import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { MessageCircle, Phone, ShoppingBag } from "lucide-react";
import { convertInquiryToOrder, fetchAdminInquiries, fetchAdminProducts, updateAdminInquiry } from "../../api/adminApi";
import { formatINR } from "../../api/shopApi";
import { triggerAdminRefresh } from "../../components/Admin/AdminLayout";
import { Button, ListState, Modal, PageHeader, Pager, SearchInput, SelectField, StatusBadge, Stepper, Tabs, TextField } from "../../components/Admin/ui";
import { useFeedback } from "../../context/AdminFeedbackContext";
import { useAdminData } from "../../hooks/useAdminData";
import { errorText, formatWhen, INQUIRY_STATUS, whatsappLink } from "../../lib/orders";

const greeting = (q) =>
  `Hi ${q.customer_name}, this is ManFlag Fitness. You asked about ${q.product_name}${q.variant_label ? ` (${q.variant_label})` : ""}. `;

function OrderFromInquiry({ inquiry, onCreated }) {
  const { fail } = useFeedback();
  const products = useAdminData(() => fetchAdminProducts({ per_page: 100 }).then((r) => r.data.data));
  const [productId, setProductId] = useState(String(inquiry.product_id || ""));
  const [optionId, setOptionId] = useState(String(inquiry.product_variant_id || ""));
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);

  const product = products.data?.find((p) => String(p.id) === productId);
  const options = product?.has_variants ? product.variants.filter((v) => v.is_active) : [];
  const chosen = product?.has_variants ? options.find((v) => String(v.id) === optionId) : product;

  const create = async () => {
    setBusy(true);
    try {
      const { data } = await convertInquiryToOrder(inquiry.id, {
        items: [{ product_id: product.id, product_variant_id: product.has_variants ? chosen.id : null, quantity }],
      });
      onCreated(data);
    } catch (err) {
      fail(errorText(err));
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl bg-white/[0.05] p-4">
      <p className="font-semibold">Make a pickup order</p>
      <SelectField label="Product" value={productId} onChange={(e) => { setProductId(e.target.value); setOptionId(""); setQuantity(1); }}>
        <option value="">Choose…</option>
        {(products.data || []).map((p) => <option key={p.id} value={p.id} disabled={p.available_stock <= 0}>{p.name}{p.available_stock <= 0 ? " (out of stock)" : ""}</option>)}
      </SelectField>
      {options.length > 0 && (
        <SelectField label="Option" value={optionId} onChange={(e) => { setOptionId(e.target.value); setQuantity(1); }}>
          <option value="">Choose…</option>
          {options.map((v) => <option key={v.id} value={v.id} disabled={v.available_stock <= 0}>{v.label}{v.available_stock <= 0 ? " (out of stock)" : ""}</option>)}
        </SelectField>
      )}
      <div className="flex items-center justify-between gap-3">
        <Stepper value={quantity} max={Math.max(1, chosen?.available_stock || 1)} onChange={setQuantity} />
        <Button icon={ShoppingBag} busy={busy} disabled={!chosen || chosen.available_stock <= 0} onClick={create}>
          {chosen ? `Create order, ${formatINR(chosen.selling_price * quantity)}` : "Create order"}
        </Button>
      </div>
    </div>
  );
}

function InquiryModal({ inquiry, onClose, onChanged }) {
  const { notify, fail } = useFeedback();
  const [status, setStatus] = useState(inquiry.status);
  const [note, setNote] = useState(inquiry.internal_note || "");
  const [busy, setBusy] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const [order, setOrder] = useState(inquiry.converted_order || null);

  const save = async (patch, done) => {
    setBusy(true);
    try {
      await updateAdminInquiry(inquiry.id, patch);
      if (done) notify(done);
      triggerAdminRefresh();
      onChanged();
      return true;
    } catch (err) {
      fail(errorText(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const replied = () => {
    if (status !== "new") return;
    setStatus("contacted");
    save({ status: "contacted" });
  };

  const statuses = Object.entries(INQUIRY_STATUS).filter(([key]) => key !== "converted" || status === "converted");

  return (
    <Modal
      title={inquiry.customer_name}
      subtitle={`${inquiry.customer_phone} · ${formatWhen(inquiry.created_at)}`}
      onClose={onClose}
      footer={<Button busy={busy} onClick={async () => (await save({ status, internal_note: note }, "Saved")) && onClose()}>Save</Button>}
    >
      <div className="space-y-5">
        <div className="rounded-xl bg-white/[0.05] p-4">
          <p className="text-xs text-white/55 mb-1">{inquiry.product_name}{inquiry.variant_label ? ` (${inquiry.variant_label})` : ""}</p>
          <p className="text-[15px] leading-relaxed whitespace-pre-line">{inquiry.message}</p>
        </div>
        <div className="flex gap-2">
          <Button as="a" icon={MessageCircle} variant="success" className="flex-1" href={whatsappLink(inquiry.customer_phone, greeting(inquiry))} target="_blank" rel="noreferrer" onClick={replied}>Reply on WhatsApp</Button>
          <Button as="a" icon={Phone} variant="secondary" href={`tel:${inquiry.customer_phone}`} onClick={replied}>Call</Button>
        </div>
        {inquiry.customer?.email && <p className="text-sm text-white/60">Email: <a className="text-white underline underline-offset-4" href={`mailto:${inquiry.customer.email}`}>{inquiry.customer.email}</a></p>}

        {order ? (
          <p className="text-sm">Order made: <Link to={`/admin/orders?open=${order.id}`} className="font-semibold text-red-300 underline underline-offset-4">{order.order_number}</Link></p>
        ) : ordering ? (
          <OrderFromInquiry inquiry={inquiry} onCreated={(created) => { setOrder(created); setStatus("converted"); notify(`Order ${created.order_number} created`); triggerAdminRefresh(); onChanged(); }} />
        ) : (
          <Button variant="secondary" icon={ShoppingBag} className="w-full" onClick={() => setOrdering(true)}>Customer wants it, make an order</Button>
        )}

        <SelectField label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          {statuses.map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
        </SelectField>
        <TextField label="Private note" multiline rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Will visit on Saturday" />
      </div>
    </Modal>
  );
}

export default function AdminInquiriesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") || "";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [active, setActive] = useState(null);
  const params = { status, search, page };
  const { data, error, loading, reload } = useAdminData(() => fetchAdminInquiries(params), JSON.stringify(params), { delay: search ? 250 : 0 });
  const counts = data?.counts || {};
  const list = data?.data?.data || [];

  return (
    <div className="space-y-4">
      <PageHeader title="Inquiries" text="Questions customers sent from product pages." />
      <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search name, mobile or product" />
      <Tabs
        label="Status"
        value={status}
        onChange={(next) => { setPage(1); setSearchParams(next ? { status: next } : {}, { replace: true }); }}
        options={[["", "All"], ...Object.entries(INQUIRY_STATUS).map(([key, { label }]) => [key, label, counts[key]])]}
      />

      <ListState loading={loading} error={error} onRetry={reload} empty={list.length === 0 && { title: search || status ? "Nothing here" : "No inquiries yet", text: search || status ? undefined : "Questions from your product pages will appear here." }}>
        <ul className="space-y-2">
          {list.map((q) => (
            <li key={q.id}>
              <button type="button" onClick={() => setActive(q)} className="w-full rounded-2xl border border-white/10 hover:border-white/25 bg-[#0e0e0e] p-4 text-left cursor-pointer">
                <span className="flex items-center gap-2">
                  <span className="font-bold">{q.customer_name}</span>
                  <StatusBadge map={INQUIRY_STATUS} value={q.status} />
                  <span className="ml-auto text-xs text-white/45 text-right">{formatWhen(q.created_at)}</span>
                </span>
                <span className="block text-sm text-white/55 mt-1">{q.product_name}</span>
                <span className="block text-sm mt-1 line-clamp-2">{q.message}</span>
                {q.internal_note && <span className="block text-xs text-amber-200/80 mt-2">Note: {q.internal_note}</span>}
              </button>
            </li>
          ))}
        </ul>
        <Pager page={data?.data} onPage={setPage} />
      </ListState>

      {active && <InquiryModal key={active.id} inquiry={active} onClose={() => setActive(null)} onChanged={reload} />}
    </div>
  );
}
