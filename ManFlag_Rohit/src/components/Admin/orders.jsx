import React, { useEffect, useState } from "react";
import { Ban, Check, MessageCircle, PackageCheck, Phone, Printer, RotateCcw } from "lucide-react";
import { fetchAdminOrder, fetchAdminSettings, handOverOrder, recordOrderPayment, updateOrderStatus } from "../../api/adminApi";
import { formatINR } from "../../api/shopApi";
import { useFeedback } from "../../context/AdminFeedbackContext";
import { useAdminData } from "../../hooks/useAdminData";
import { printReceipt } from "../../lib/receipt";
import {
  dueAmount, errorText, formatWhen, itemName, methodLabel, orderMessage, ORDER_STATUS, PAY_METHODS, PAYMENT_STATUS, whatsappLink,
} from "../../lib/orders";
import { triggerAdminRefresh } from "./AdminLayout";
import { Button, ListState, Modal, StatusBadge, TextField } from "./ui";

/** Every order change goes through here: same messages, same refresh, no double submits. */
export function useOrderActions(onChanged) {
  const { notify, fail } = useFeedback();
  const [busyId, setBusyId] = useState(null);

  const run = async (order, request, done) => {
    setBusyId(order.id);
    try {
      const { data } = await request();
      notify(done);
      onChanged(data);
      triggerAdminRefresh();
      return data;
    } catch (err) {
      fail(errorText(err));
      return null;
    } finally {
      setBusyId(null);
    }
  };

  return {
    busyId,
    confirm: (o) => run(o, () => updateOrderStatus(o.id, { order_status: "confirmed" }), `${o.customer_name}'s order confirmed`),
    ready: (o) => run(o, () => updateOrderStatus(o.id, { order_status: "ready_for_pickup" }), `${o.customer_name}'s order is ready for pickup`),
    cancel: (o, note, restock) => run(o, () => updateOrderStatus(o.id, { order_status: "cancelled", note, restore_stock: restock }), "Order cancelled"),
    handOver: (o, method, amount) => run(o, () => handOverOrder(o.id, method ? { method, amount } : {}), method ? `${formatINR(amount)} received, order completed` : "Order completed"),
    pay: (o, payload) => run(o, () => recordOrderPayment(o.id, payload), payload.type === "refund" ? "Refund saved" : "Payment saved"),
  };
}

export const itemsSummary = (order) =>
  (order.items || []).map((i) => `${itemName(i)} × ${i.quantity}`).join(", ");

/** The one obvious next step for an order, shown directly in lists. */
export function NextStepButton({ order, actions, onOpen, className = "" }) {
  const busy = actions.busyId === order.id;
  if (order.order_status === "pending_confirmation")
    return <Button size="sm" icon={Check} busy={busy} onClick={() => actions.confirm(order)} className={className}>Confirm</Button>;
  if (order.order_status === "confirmed")
    return <Button size="sm" icon={PackageCheck} busy={busy} onClick={() => actions.ready(order)} className={className}>Mark ready</Button>;
  if (order.order_status === "ready_for_pickup")
    return <Button size="sm" variant="success" busy={busy} onClick={onOpen} className={className}>Hand over</Button>;
  if (dueAmount(order) > 0)
    return <Button size="sm" variant="secondary" onClick={onOpen} className={className}>Take payment</Button>;
  return null;
}

export function OrderRow({ order, actions, onOpen }) {
  const due = dueAmount(order);
  return (
    <li className="rounded-2xl border border-white/10 bg-[#0e0e0e] hover:border-white/25 transition-colors flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
      <button type="button" onClick={onOpen} className="flex-1 basis-60 min-w-0 text-left cursor-pointer">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-bold">{order.customer_name}</span>
          <StatusBadge map={ORDER_STATUS} value={order.order_status} />
        </span>
        <span className="block text-sm text-white/70 mt-1 truncate">{itemsSummary(order)}</span>
        <span className="block text-xs text-white/45 mt-1">
          {order.order_number} · {formatWhen(order.created_at)}{order.source === "counter" ? " · Counter" : ""}
        </span>
      </button>
      <div className="text-right ml-auto">
        <p className="font-bold tabular-nums">{formatINR(order.total_amount)}</p>
        <p className={`text-xs mt-0.5 ${due > 0 ? "text-amber-300" : "text-white/50"}`}>
          {due > 0 ? `${formatINR(due)} to collect` : order.order_status === "cancelled" && Number(order.paid_amount) > 0 ? "Refund pending" : PAYMENT_STATUS[order.payment_status]?.label}
        </p>
      </div>
      <NextStepButton order={order} actions={actions} onOpen={onOpen} className="w-full sm:w-36" />
    </li>
  );
}

function PaymentButtons({ order, due, actions, completes }) {
  const [amount, setAmount] = useState(String(due));
  const value = completes ? due : Number(amount);
  const valid = value > 0 && value <= due;
  return (
    <div className="space-y-3">
      {!completes && (
        <TextField label="Amount received" prefix="₹" type="number" inputMode="decimal" min="1" max={due} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} hint={value > due ? `Only ${formatINR(due)} is due.` : undefined} />
      )}
      <div className="grid grid-cols-3 gap-2">
        {PAY_METHODS.map(([key, label]) => (
          <Button key={key} variant="success" size="lg" disabled={!valid || actions.busyId === order.id} onClick={() => (completes ? actions.handOver(order, key, due) : actions.pay(order, { amount: value, method: key }))}>
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}

function CancelForm({ order, actions, onDone }) {
  const [reason, setReason] = useState("");
  const stockLeft = ["confirmed", "ready_for_pickup", "completed"].includes(order.order_status);
  // Goods still in the shop go back on the shelf by default; after pickup the owner must check them first
  const [restock, setRestock] = useState(order.order_status !== "completed");
  return (
    <div className="rounded-xl border border-red-500/40 bg-red-500/[0.06] p-4 space-y-4">
      <p className="font-semibold">Cancel this order?</p>
      <TextField label="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Customer changed their mind" />
      {stockLeft && (
        <label className="flex items-start gap-3 text-sm text-white/85 cursor-pointer">
          <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} className="mt-0.5 w-5 h-5 accent-red-600" />
          {order.order_status === "completed" ? "Items came back in good condition, add them to stock" : "Put the items back in stock"}
        </label>
      )}
      <div className="flex gap-2 justify-end">
        <Button variant="secondary" onClick={onDone}>Keep order</Button>
        <Button variant="danger" busy={actions.busyId === order.id} onClick={async () => (await actions.cancel(order, reason || undefined, stockLeft && restock)) && onDone()}>
          Cancel order
        </Button>
      </div>
    </div>
  );
}

/** The owner chooses how the money went back, so the cash count for the day stays right. */
function RefundForm({ order, amount, actions }) {
  const { confirm } = useFeedback();
  const refund = async (method, label) => {
    const ok = await confirm({
      title: `Refund ${formatINR(amount)} by ${label}?`,
      text: `This records that you gave ${formatINR(amount)} back to ${order.customer_name}. No money is sent automatically.`,
      confirmLabel: "Yes, refunded",
      danger: true,
    });
    if (ok) actions.pay(order, { amount, method, type: "refund" });
  };
  return (
    <div className="rounded-xl border border-amber-400/40 bg-amber-400/[0.06] p-4 space-y-3">
      <p className="text-sm">{formatINR(amount)} was paid on this cancelled order. How did you give it back?</p>
      <div className="grid grid-cols-3 gap-2">
        {PAY_METHODS.map(([key, label]) => (
          <Button key={key} variant="secondary" disabled={actions.busyId === order.id} onClick={() => refund(key, label)}>{label}</Button>
        ))}
      </div>
    </div>
  );
}

/** Full order details with only the actions that make sense right now. */
export function OrderPanel({ orderId, onClose, onChanged }) {
  const [order, setOrder] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const loaded = useAdminData(() => fetchAdminOrder(orderId).then((r) => r.data), orderId);
  const store = useAdminData(() => fetchAdminSettings().then((r) => r.data));
  const actions = useOrderActions((next) => {
    setOrder(next);
    onChanged?.(next);
  });

  const current = order || loaded.data;
  if (!current) {
    return (
      <Modal title="Order" onClose={onClose}>
        <ListState loading={loaded.loading} error={loaded.error} onRetry={loaded.reload} />
      </Modal>
    );
  }

  const status = current.order_status;
  const due = dueAmount(current);
  const isOpen = ["pending_confirmation", "confirmed", "ready_for_pickup"].includes(status);
  const refundable = Number(current.paid_amount);
  const wa = whatsappLink(current.customer_phone, orderMessage(current));
  const busy = actions.busyId === current.id;

  return (
    <Modal
      title={current.customer_name}
      subtitle={`${current.order_number} · ${formatWhen(current.created_at)}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" icon={Printer} onClick={() => printReceipt(current, store.data || {})}>Receipt</Button>
          {(status !== "cancelled") && !cancelling && (
            <Button variant="danger" icon={Ban} onClick={() => setCancelling(true)}>
              {status === "completed" ? "Return / cancel" : "Cancel"}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge map={ORDER_STATUS} value={status} />
          <StatusBadge map={PAYMENT_STATUS} value={current.payment_status} />
          {current.customer_phone && (
            <span className="flex gap-2 ml-auto">
              <Button as="a" size="sm" variant="secondary" icon={Phone} href={`tel:${current.customer_phone}`}>Call</Button>
              <Button as="a" size="sm" variant="secondary" icon={MessageCircle} href={wa} target="_blank" rel="noreferrer">WhatsApp</Button>
            </span>
          )}
        </div>

        {cancelling && <CancelForm order={current} actions={actions} onDone={() => setCancelling(false)} />}

        {!cancelling && isOpen && (
          <div className="rounded-xl bg-white/[0.05] p-4 space-y-4">
            {status === "pending_confirmation" && (
              <Button size="lg" icon={Check} busy={busy} className="w-full" onClick={() => actions.confirm(current)}>Confirm order</Button>
            )}
            {status === "confirmed" && (
              <Button size="lg" icon={PackageCheck} busy={busy} className="w-full" onClick={() => actions.ready(current)}>Items packed, mark ready</Button>
            )}
            <div className={status === "ready_for_pickup" ? "" : "border-t border-white/10 pt-4"}>
              <p className="text-sm font-semibold mb-3">
                {due > 0 ? `Customer is here? Collect ${formatINR(due)} and hand over` : "Already paid. Hand over the items"}
              </p>
              {due > 0 ? (
                <>
                  <PaymentButtons key={due} order={current} due={due} actions={actions} completes />
                  <button type="button" disabled={busy} onClick={() => actions.handOver(current)} className="min-h-11 mt-1 w-full text-sm text-white/65 hover:text-white cursor-pointer">
                    Hand over now, customer pays later
                  </button>
                </>
              ) : (
                <Button variant="success" size="lg" busy={busy} className="w-full" onClick={() => actions.handOver(current)}>Hand over</Button>
              )}
            </div>
          </div>
        )}

        {!cancelling && status === "completed" && due > 0 && (
          <div className="rounded-xl border border-amber-400/40 bg-amber-400/[0.06] p-4 space-y-3">
            <p className="font-semibold text-amber-200">{formatINR(due)} still to collect</p>
            <PaymentButtons key={due} order={current} due={due} actions={actions} />
          </div>
        )}

        {status === "cancelled" && refundable > 0 && (
          <RefundForm order={current} amount={refundable} actions={actions} />
        )}

        <div className="divide-y divide-white/10">
          {current.items?.map((item) => (
            <div key={item.id} className="flex justify-between gap-4 py-3 text-sm">
              <div>
                <p className="font-semibold">{itemName(item)}</p>
                <p className="text-white/50 text-xs mt-0.5">{formatINR(item.unit_price)} × {item.quantity}</p>
              </div>
              <p className="font-semibold tabular-nums">{formatINR(item.line_total)}</p>
            </div>
          ))}
          <dl className="pt-3 space-y-1.5 text-sm">
            {Number(current.discount_amount) > 0 && (
              <div className="flex justify-between text-white/65"><dt>Discount</dt><dd>− {formatINR(current.discount_amount)}</dd></div>
            )}
            <div className="flex justify-between text-base font-extrabold"><dt>Total</dt><dd>{formatINR(current.total_amount)}</dd></div>
            {current.payments?.map((p) => (
              <div key={p.id} className="flex justify-between text-white/65">
                <dt>{p.type === "refund" ? "Refunded" : "Paid"} by {methodLabel(p.method)}{p.reference ? ` (${p.reference})` : ""} · {formatWhen(p.paid_at)}</dt>
                <dd>{p.type === "refund" ? "− " : ""}{formatINR(p.amount)}</dd>
              </div>
            ))}
          </dl>
        </div>

        {current.customer_note && (
          <p className="text-sm bg-white/[0.05] rounded-xl p-3.5"><span className="text-white/50">Customer note: </span>{current.customer_note}</p>
        )}

        <details className="text-sm">
          <summary className="min-h-11 flex items-center text-white/65 cursor-pointer">Order history</summary>
          <ol className="border-l border-white/15 ml-1.5 pl-4 space-y-3 pt-1">
            {current.status_history?.map((h) => (
              <li key={h.id}>
                <p>{h.note || ORDER_STATUS[h.to_status]?.label}{h.note && h.from_status !== h.to_status && h.from_status ? ` · ${ORDER_STATUS[h.to_status]?.label}` : ""}</p>
                <p className="text-xs text-white/45">{formatWhen(h.created_at)}{h.user ? ` · ${h.user.name}` : ""}</p>
              </li>
            ))}
          </ol>
        </details>

        {!cancelling && status === "completed" && (
          <Button variant="ghost" size="sm" icon={RotateCcw} busy={busy} onClick={() => actions.ready(current)}>
            Completed by mistake? Move back to Ready
          </Button>
        )}
      </div>
    </Modal>
  );
}

/** Opens the order named in ?open=ID, so orders can be linked from anywhere. */
export function useOrderFromUrl(searchParams, setSearchParams) {
  const openId = Number(searchParams.get("open")) || null;
  const setOpenId = (id) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (id) next.set("open", id);
      else next.delete("open");
      return next;
    }, { replace: true });
  return [openId, setOpenId];
}

export function useDocumentRefresh(reload) {
  useEffect(() => {
    window.addEventListener("manflag-admin-refresh", reload);
    return () => window.removeEventListener("manflag-admin-refresh", reload);
  }, [reload]);
}
