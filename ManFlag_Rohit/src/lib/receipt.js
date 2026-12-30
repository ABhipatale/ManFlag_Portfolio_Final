import { formatINR } from "../api/shopApi";
import { dueAmount, formatWhen, itemName, methodLabel } from "./orders";

const esc = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const row = (left, right, cls = "") =>
  `<tr class="${cls}"><td>${esc(left)}</td><td class="r">${esc(right)}</td></tr>`;

/** Prints an 80 mm style receipt from a hidden frame, so the admin screen itself is never printed. */
export const printReceipt = (order, store = {}) => {
  const due = dueAmount(order);
  const payments = (order.payments || [])
    .map((p) =>
      row(`${p.type === "refund" ? "Refund" : "Paid"} (${methodLabel(p.method)})`, formatINR(p.amount))
    )
    .join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(order.order_number)}</title><style>
    @page{margin:6mm} body{font:12px/1.45 system-ui,sans-serif;color:#000;width:72mm;margin:0 auto}
    h1{font-size:16px;margin:0;text-align:center} .c{text-align:center} p{margin:2px 0}
    table{width:100%;border-collapse:collapse;border-top:1px dashed #000;margin-top:8px;padding-top:6px}
    td{padding:3px 0;vertical-align:top} .r{text-align:right;white-space:nowrap;padding-left:8px}
    .t td{font-weight:700;font-size:14px;border-top:1px dashed #000}</style></head><body>
    <h1>${esc(store.business_name || "ManFlag Fitness")}</h1>
    <p class="c">${esc(store.shop_address)}</p><p class="c">${esc(store.contact_number)}</p>
    <table>${row("Receipt", order.order_number)}${row("Date", formatWhen(order.created_at).replace(/^Today|^Yesterday/, new Date(order.created_at).toLocaleDateString("en-IN")))}
    ${row("Customer", order.customer_name)}${order.customer_phone ? row("Mobile", order.customer_phone) : ""}</table>
    <table>${(order.items || []).map((i) => row(`${itemName(i)} × ${i.quantity}`, formatINR(i.line_total))).join("")}</table>
    <table>${Number(order.discount_amount) > 0 ? row("Subtotal", formatINR(order.subtotal)) + row("Discount", `- ${formatINR(order.discount_amount)}`) : ""}
    ${row("Total", formatINR(order.total_amount), "t")}${payments}${due > 0 ? row("Balance due", formatINR(due), "t") : ""}</table>
    <p class="c" style="margin-top:12px">Thank you. Train hard!</p></body></html>`;

  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0;visibility:hidden";
  frame.srcdoc = html;
  frame.onload = () => {
    frame.contentWindow.onafterprint = () => frame.remove();
    frame.contentWindow.focus();
    frame.contentWindow.print();
  };
  document.body.appendChild(frame);
};
