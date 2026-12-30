import { formatINR } from "../api/shopApi";

/** Best human-readable message from an API error: the exact field problem first. */
export const errorText = (err, fallback = "Something went wrong. Please try again.") =>
  (err?.errors && Object.values(err.errors).flat()[0]) || err?.message || fallback;

export const ORDER_STATUS = {
  pending_confirmation: { label: "New", tone: "amber" },
  confirmed: { label: "Confirmed", tone: "blue" },
  ready_for_pickup: { label: "Ready", tone: "violet" },
  completed: { label: "Completed", tone: "green" },
  cancelled: { label: "Cancelled", tone: "gray" },
};

export const PAYMENT_STATUS = {
  unpaid: { label: "Unpaid", tone: "red" },
  partially_paid: { label: "Part paid", tone: "amber" },
  paid: { label: "Paid", tone: "green" },
  refunded: { label: "Refunded", tone: "gray" },
};

export const STOCK_STATUS = {
  in_stock: { label: "In stock", tone: "green" },
  low_stock: { label: "Low", tone: "amber" },
  out_of_stock: { label: "Out of stock", tone: "red" },
};

export const INQUIRY_STATUS = {
  new: { label: "New", tone: "amber" },
  contacted: { label: "Contacted", tone: "blue" },
  interested: { label: "Interested", tone: "violet" },
  converted: { label: "Ordered", tone: "green" },
  closed: { label: "Closed", tone: "gray" },
};

export const PAY_METHODS = [
  ["cash", "Cash"],
  ["upi", "UPI"],
  ["card", "Card"],
];

export const methodLabel = (method) =>
  ({ cash: "Cash", upi: "UPI", card: "Card", other: "Other" })[method] || method;

export const itemName = (item) =>
  `${item.product_name}${item.variant_label ? ` (${item.variant_label})` : ""}`;

export const dueAmount = (order) =>
  order.order_status === "cancelled" || order.payment_status === "refunded"
    ? 0
    : Math.max(0, Number(order.total_amount) - Number(order.paid_amount));

export const formatWhen = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  const time = date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86400000);
  if (days === 0) return `Today, ${time}`;
  if (days === 1) return `Yesterday, ${time}`;
  return `${date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}, ${time}`;
};

/** Opens WhatsApp with a ready-written message. The owner still presses send. */
export const whatsappLink = (phone, message) => {
  const digits = String(phone || "").replace(/\D/g, "").replace(/^0/, "");
  if (!digits) return null;
  const number = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
};

export const orderMessage = (order) => {
  const hello = `Hi ${order.customer_name}, this is ManFlag Fitness.`;
  const due = dueAmount(order);
  const items = (order.items || []).map((i) => `${itemName(i)} x ${i.quantity}`).join(", ");
  const pay = due > 0 ? ` Amount to pay: ${formatINR(due)}.` : "";
  switch (order.order_status) {
    case "ready_for_pickup":
      return `${hello} Your order ${order.order_number} (${items}) is ready for pickup at the gym.${pay}`;
    case "completed":
      return due > 0
        ? `${hello} A gentle reminder: ${formatINR(due)} is pending for your order ${order.order_number} (${items}). Thank you!`
        : `${hello} Thank you for your purchase! Order ${order.order_number}: ${items}. Total: ${formatINR(order.total_amount)}.`;
    case "cancelled":
      return `${hello} Your order ${order.order_number} has been cancelled. Please message us if you have any questions.`;
    default:
      return `${hello} We have received your order ${order.order_number} (${items}). Total: ${formatINR(order.total_amount)}. We will tell you when it is ready.`;
  }
};
