import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, MessageCircle, Printer, ShoppingCart, Trash2 } from "lucide-react";
import { createCounterSale, fetchAdminCategories, fetchAdminProducts, fetchAdminSettings, lookupCustomer } from "../../api/adminApi";
import { formatINR } from "../../api/shopApi";
import { triggerAdminRefresh } from "../../components/Admin/AdminLayout";
import { Button, IconButton, ListState, Modal, PageHeader, SearchInput, Stepper, Tabs, TextField, Thumb } from "../../components/Admin/ui";
import { useFeedback } from "../../context/AdminFeedbackContext";
import { useAdminData } from "../../hooks/useAdminData";
import { useRequestRef } from "../../hooks/useRequestRef";
import { errorText, methodLabel, orderMessage, PAY_METHODS, whatsappLink } from "../../lib/orders";
import { printReceipt } from "../../lib/receipt";

const PAGE_SIZE = 100;
const emptyCustomer = { phone: "", name: "" };

function ProductTile({ product, inBill, onPick }) {
  const out = product.available_stock <= 0;
  return (
    <button
      type="button"
      disabled={out}
      onClick={onPick}
      className={`relative text-left rounded-2xl border bg-[#0e0e0e] p-3 flex sm:flex-col gap-3 items-center sm:items-stretch transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${inBill ? "border-red-500" : "border-white/10 hover:border-white/35"}`}
    >
      <Thumb url={product.images?.[0]?.image_url} className="w-14 h-14 sm:w-full sm:h-auto sm:aspect-[4/3]" />
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold leading-snug line-clamp-2">{product.name}</span>
        <span className="flex flex-wrap items-baseline justify-between gap-x-2 mt-1 whitespace-nowrap">
          <span className="font-bold tabular-nums">{product.has_variants ? "From " : ""}{formatINR(product.selling_price)}</span>
          <span className="text-xs text-white/55">{out ? "Out" : `${product.available_stock} left`}</span>
        </span>
      </span>
      {inBill > 0 && (
        <span className="absolute top-2 right-2 min-w-7 h-7 px-2 rounded-full bg-red-600 text-sm font-bold flex items-center justify-center">{inBill}</span>
      )}
    </button>
  );
}

function Bill({ lines, setQuantity, remove, onSold }) {
  const { fail } = useFeedback();
  const [method, setMethod] = useState("cash");
  const [discount, setDiscount] = useState("");
  const [customer, setCustomer] = useState(emptyCustomer);
  const [busy, setBusy] = useState(false);
  const refFor = useRequestRef();

  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const total = Math.max(0, subtotal - (Number(discount) || 0));
  const phoneDigits = customer.phone.replace(/\D/g, "");

  // Returning customer: fill in the name from the mobile number
  useEffect(() => {
    if (phoneDigits.length !== 10) return;
    let live = true;
    lookupCustomer(phoneDigits)
      .then(({ data }) => live && data && setCustomer((c) => (c.name ? c : { ...c, name: data.name })))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [phoneDigits]);

  const complete = async () => {
    const sale = {
      items: lines.map((l) => ({ product_id: l.product_id, product_variant_id: l.product_variant_id, quantity: l.quantity })),
      payment_method: method,
      discount_amount: Number(discount) || 0,
      customer_phone: customer.phone || null,
      customer_name: customer.name || null,
    };
    setBusy(true);
    try {
      const { data } = await createCounterSale({ ...sale, client_ref: refFor(sale) });
      triggerAdminRefresh();
      onSold(data);
    } catch (err) {
      fail(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (lines.length === 0) {
    return <p className="text-sm text-white/55 text-center py-14">Tap a product to add it to the bill.</p>;
  }

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-white/10">
        {lines.map((l) => (
          <li key={l.key} className="py-3 first:pt-0">
            <div className="flex justify-between gap-3 text-sm">
              <p className="font-semibold">{l.name}{l.label && <span className="block text-xs font-normal text-white/55">{l.label}</span>}</p>
              <p className="font-semibold tabular-nums">{formatINR(l.price * l.quantity)}</p>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <Stepper value={l.quantity} max={l.max} onChange={(q) => setQuantity(l.key, q)} label={l.name} />
              <span className="text-xs text-white/50 flex-1">{l.quantity >= l.max ? "No more in stock" : `${formatINR(l.price)} each`}</span>
              <IconButton label={`Remove ${l.name}`} icon={Trash2} className="border-0" onClick={() => remove(l.key)} />
            </div>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-2 gap-3">
        <TextField label={method === "later" ? "Mobile (needed)" : "Mobile (optional)"} type="tel" inputMode="numeric" autoComplete="off" value={customer.phone} onChange={(e) => setCustomer((c) => ({ ...c, phone: e.target.value }))} />
        <TextField label="Customer name" autoComplete="off" value={customer.name} onChange={(e) => setCustomer((c) => ({ ...c, name: e.target.value }))} />
      </div>

      <div role="group" aria-label="Payment" className="grid grid-cols-4 gap-2">
        {[...PAY_METHODS, ["later", "Pay later"]].map(([key, label]) => (
          <button key={key} type="button" aria-pressed={method === key} onClick={() => setMethod(key)} className={`min-h-12 rounded-xl text-[13px] font-semibold border transition-colors cursor-pointer ${method === key ? "bg-white text-black border-white" : "border-white/15 text-white/75 hover:border-white/40"}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="flex items-end justify-between gap-4">
        <TextField label="Discount" prefix="₹" type="number" inputMode="decimal" min="0" max={subtotal} className="w-28" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="0" />
        <p className="text-right">
          <span className="block text-xs text-white/55">Total</span>
          <span className="text-3xl font-extrabold tabular-nums">{formatINR(total)}</span>
        </p>
      </div>

      <Button size="lg" variant="success" busy={busy} className="w-full" onClick={complete}>
        {method === "later" ? `Give now, collect ${formatINR(total)} later` : `${methodLabel(method)} received, complete sale`}
      </Button>
    </div>
  );
}

export default function AdminSellPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [lines, setLines] = useState([]);
  const [choosing, setChoosing] = useState(null);
  const [billOpen, setBillOpen] = useState(false);
  const [sold, setSold] = useState(null);
  const [billNo, setBillNo] = useState(1);

  const store = useAdminData(() => fetchAdminSettings().then((r) => r.data));
  const categories = useAdminData(() => fetchAdminCategories().then((r) => r.data));
  const everything = useAdminData(() => fetchAdminProducts({ per_page: PAGE_SIZE }).then((r) => r.data));

  // Small catalogue: filter instantly here. Large catalogue: ask the server.
  const isLarge = (everything.data?.last_page || 1) > 1;
  const serverKey = isLarge ? `${search}|${category}` : "";
  const found = useAdminData(
    () => (isLarge ? fetchAdminProducts({ per_page: PAGE_SIZE, search, category_id: category || undefined }).then((r) => r.data) : Promise.resolve(null)),
    serverKey,
    { delay: 250 }
  );

  const products = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    const list = (isLarge ? found.data : everything.data)?.data || [];
    return list
      .filter((p) => !category || String(p.category_id) === category)
      .filter((p) => {
        const text = `${p.name} ${p.brand || ""} ${p.sku} ${(p.variants || []).map((v) => v.label).join(" ")}`.toLowerCase();
        return isLarge || words.every((w) => text.includes(w));
      })
      .sort((a, b) => (b.available_stock > 0) - (a.available_stock > 0) || a.name.localeCompare(b.name));
  }, [everything.data, found.data, isLarge, search, category]);

  const add = (product, option = null) => {
    const item = option || product;
    const key = `${product.id}-${option?.id ?? 0}`;
    setLines((prev) => {
      const line = prev.find((l) => l.key === key);
      if (line) return prev.map((l) => (l.key === key ? { ...l, quantity: Math.min(l.max, l.quantity + 1) } : l));
      return [...prev, {
        key, product_id: product.id, product_variant_id: option?.id ?? null, name: product.name, label: option?.label,
        price: Number(item.selling_price), max: item.available_stock, quantity: 1,
      }];
    });
    setChoosing(null);
  };

  const finish = (order) => {
    setSold(order);
    setBillOpen(false);
    setLines([]);
    setBillNo((n) => n + 1);
    setSearch("");
    everything.reload();
    if (isLarge) found.reload();
  };

  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const total = lines.reduce((n, l) => n + l.price * l.quantity, 0);
  const bill = (
    <Bill
      key={billNo}
      lines={lines}
      setQuantity={(key, quantity) => setLines((prev) => prev.map((l) => (l.key === key ? { ...l, quantity } : l)))}
      remove={(key) => setLines((prev) => prev.filter((l) => l.key !== key))}
      onSold={finish}
    />
  );
  const usedCategories = (categories.data || []).filter((c) => c.products_count > 0);

  return (
    <div className="lg:grid lg:grid-cols-[1fr_380px] lg:gap-6 lg:items-start">
      <div className="space-y-4">
        <PageHeader title="Sell at counter" text="Tap products, choose payment, done. Stock updates by itself." />
        <SearchInput value={search} onChange={setSearch} placeholder="Search product, flavour or brand" />
        {usedCategories.length > 1 && (
          <Tabs label="Category" value={category} onChange={setCategory} options={[["", "All"], ...usedCategories.map((c) => [String(c.id), c.name])]} />
        )}
        <ListState
          loading={everything.loading}
          error={everything.error || found.error}
          onRetry={() => { everything.reload(); found.reload(); }}
          empty={products.length === 0 && { title: "No products found", text: search ? "Try a shorter word." : "Add your first product to start selling." }}
        >
          <div className="grid sm:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-3 pb-20 lg:pb-0">
            {products.map((p) => (
              <ProductTile
                key={p.id}
                product={p}
                inBill={lines.filter((l) => l.product_id === p.id).reduce((n, l) => n + l.quantity, 0)}
                onPick={() => (p.has_variants ? setChoosing(p) : add(p))}
              />
            ))}
          </div>
        </ListState>
      </div>

      <aside className="hidden lg:block sticky top-8 rounded-2xl border border-white/12 bg-[#0e0e0e] p-5 max-h-[calc(100vh-4rem)] overflow-y-auto">
        <h2 className="text-lg font-bold mb-4">Bill{count > 0 && <span className="text-white/50 font-medium"> · {count} item{count > 1 ? "s" : ""}</span>}</h2>
        {!billOpen && bill}
      </aside>

      {count > 0 && (
        <button type="button" onClick={() => setBillOpen(true)} className="lg:hidden fixed z-30 inset-x-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] min-h-14 rounded-2xl bg-emerald-600 px-5 flex items-center justify-between font-bold shadow-2xl cursor-pointer">
          <span className="flex items-center gap-2.5"><ShoppingCart size={20} /> {count} item{count > 1 ? "s" : ""}</span>
          <span>{formatINR(total)} · Bill</span>
        </button>
      )}
      {billOpen && <Modal title="Bill" onClose={() => setBillOpen(false)}>{bill}</Modal>}

      {choosing && (
        <Modal title={choosing.name} subtitle="Which one?" size="sm" onClose={() => setChoosing(null)}>
          <div className="space-y-2">
            {choosing.variants.filter((v) => v.is_active).map((v) => (
              <button key={v.id} type="button" disabled={v.available_stock <= 0} onClick={() => add(choosing, v)} className="w-full min-h-14 rounded-xl border border-white/15 hover:border-red-500 px-4 flex items-center justify-between gap-4 text-left cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
                <span className="font-semibold">{v.label}<span className="block text-xs font-normal text-white/55">{v.available_stock > 0 ? `${v.available_stock} left` : "Out of stock"}</span></span>
                <span className="font-bold tabular-nums">{formatINR(v.selling_price)}</span>
              </button>
            ))}
          </div>
        </Modal>
      )}

      {sold && (
        <Modal title="Sale completed" size="sm" onClose={() => setSold(null)}>
          <div className="text-center space-y-5">
            <CheckCircle2 size={52} className="mx-auto text-emerald-400" />
            <div>
              <p className="text-3xl font-extrabold tabular-nums">{formatINR(sold.total_amount)}</p>
              <p className="text-sm text-white/60 mt-1">
                {sold.payment_status === "paid" ? `Paid by ${methodLabel(sold.payment_method)}` : `To collect later from ${sold.customer_name}`} · {sold.order_number}
              </p>
            </div>
            <Button size="lg" className="w-full" onClick={() => setSold(null)}>Next customer</Button>
            <div className="flex gap-2">
              <Button variant="secondary" icon={Printer} className="flex-1" onClick={() => printReceipt(sold, store.data || {})}>Print</Button>
              {sold.customer_phone && (
                <Button as="a" variant="secondary" icon={MessageCircle} className="flex-1" target="_blank" rel="noreferrer" href={whatsappLink(sold.customer_phone, orderMessage(sold))}>WhatsApp</Button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
