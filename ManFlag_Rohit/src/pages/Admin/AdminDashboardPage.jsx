import React from "react";
import { Link, useSearchParams } from "react-router-dom";
import { MessageCircle, Package, ShoppingCart, Warehouse } from "lucide-react";
import { fetchDashboard, updateAdminInquiry } from "../../api/adminApi";
import { formatINR } from "../../api/shopApi";
import BarChart from "../../components/Admin/BarChart";
import { OrderPanel, OrderRow, useDocumentRefresh, useOrderActions, useOrderFromUrl } from "../../components/Admin/orders";
import { Badge, Button, ListState, Panel, Thumb } from "../../components/Admin/ui";
import { useAdminAuth } from "../../context/AdminAuthContext";
import { useAdminData } from "../../hooks/useAdminData";
import { methodLabel, ORDER_STATUS, whatsappLink } from "../../lib/orders";

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};

export default function AdminDashboardPage() {
  const { user } = useAdminAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [openId, setOpenId] = useOrderFromUrl(searchParams, setSearchParams);
  const { data, error, loading, reload } = useAdminData(() => fetchDashboard().then((r) => r.data));
  const actions = useOrderActions(() => {}); // the refresh event below reloads this page
  useDocumentRefresh(reload);

  if (!data) return <ListState loading={loading} error={error} onRetry={reload} />;

  const { summary: s, action_orders: orders, open_inquiries: inquiries, low_stock_alerts: stock } = data;
  const methods = Object.entries(data.today_by_method).filter(([, amount]) => amount !== 0);
  const nothingToDo = orders.length === 0 && inquiries.length === 0;
  const openCount = s.total_orders - s.completed_orders - s.cancelled_orders;

  const replyTo = (inquiry) => {
    updateAdminInquiry(inquiry.id, { status: "contacted" }).then(reload).catch(() => {});
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-white/55">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
        <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight">{greeting()}, {user.name.split(" ")[0]}</h1>
      </div>

      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-4">
        <Panel>
          <p className="text-sm text-white/60">Money received today</p>
          <p className="text-4xl font-extrabold tabular-nums mt-1">{formatINR(s.today_sales)}</p>
          <p className="text-sm text-white/65 mt-2">
            {methods.length > 0 ? methods.map(([m, amount]) => `${methodLabel(m)} ${formatINR(amount)}`).join("  ·  ") : "No payments yet today"}
          </p>
          <div className="grid grid-cols-3 gap-3 border-t border-white/10 mt-5 pt-4 text-sm">
            <div><p className="text-white/55 text-xs">Orders today</p><p className="font-bold mt-0.5">{s.today_orders}</p></div>
            <div><p className="text-white/55 text-xs">This month</p><p className="font-bold mt-0.5">{formatINR(s.monthly_sales)}</p></div>
            <Link to="/admin/orders?status=due" className="group">
              <p className="text-white/55 text-xs">To collect</p>
              <p className={`font-bold mt-0.5 group-hover:underline ${s.pending_payment > 0 ? "text-amber-300" : ""}`}>{formatINR(s.pending_payment)}</p>
            </Link>
          </div>
        </Panel>

        <div className="grid grid-cols-2 gap-3">
          <Link to="/admin/sell" className="col-span-2 min-h-20 rounded-2xl bg-red-600 hover:bg-red-500 transition-colors flex items-center justify-center gap-3 text-lg font-bold">
            <ShoppingCart size={24} /> Sell at counter
          </Link>
          <Link to="/admin/products?new=1" className="min-h-20 rounded-2xl bg-white/[0.07] hover:bg-white/[0.13] transition-colors flex flex-col items-center justify-center gap-2 text-sm font-semibold">
            <Package size={20} /> Add product
          </Link>
          <Link to="/admin/inventory" className="min-h-20 rounded-2xl bg-white/[0.07] hover:bg-white/[0.13] transition-colors flex flex-col items-center justify-center gap-2 text-sm font-semibold">
            <Warehouse size={20} /> Add stock
          </Link>
        </div>
      </div>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">To do now</h2>
          {openCount > orders.length && <Link to="/admin/orders" className="text-sm text-red-400 hover:underline">All {openCount} open orders</Link>}
        </div>
        {nothingToDo ? (
          <p className="rounded-2xl border border-dashed border-white/15 p-6 text-center text-sm text-white/60">All caught up. New online orders and inquiries will appear here.</p>
        ) : (
          <ul className="space-y-2">
            {orders.map((order) => (
              <OrderRow key={order.id} order={order} actions={actions} onOpen={() => setOpenId(order.id)} />
            ))}
            {inquiries.map((q) => (
              <li key={`q${q.id}`} className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-4 flex flex-wrap items-center gap-x-4 gap-y-3">
                <Link to="/admin/inquiries" className="flex-1 basis-60 min-w-0">
                  <span className="flex items-center gap-2 font-bold">{q.customer_name} <Badge tone="blue">Question</Badge></span>
                  <span className="block text-sm text-white/70 mt-1 truncate">{q.product_name}: {q.message}</span>
                </Link>
                <Button as="a" size="sm" variant="secondary" icon={MessageCircle} className="w-full sm:w-36" target="_blank" rel="noreferrer" onClick={() => replyTo(q)} href={whatsappLink(q.customer_phone, `Hi ${q.customer_name}, this is ManFlag Fitness. You asked about ${q.product_name}. `)}>
                  Reply
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid lg:grid-cols-2 gap-4">
        <Panel title="Running low" action={<Link to="/admin/inventory?filter=low_stock" className="text-sm text-red-400 hover:underline">Open stock</Link>}>
          {stock.length === 0 ? (
            <p className="text-sm text-white/55 py-4">Everything is well stocked.</p>
          ) : (
            <ul className="divide-y divide-white/10">
              {stock.map((row) => (
                <li key={`${row.product_id}-${row.product_variant_id}`} className="py-2.5 flex items-center gap-3">
                  <Thumb url={row.image_url} className="w-10 h-10" />
                  <div className="flex-1 min-w-0 text-sm">
                    <p className="font-semibold truncate">{row.product_name}</p>
                    {row.variant_label && <p className="text-xs text-white/55 truncate">{row.variant_label}</p>}
                  </div>
                  <Badge tone={row.available_stock === 0 ? "red" : "amber"}>{row.available_stock === 0 ? "Out of stock" : `${row.available_stock} left`}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Last 14 days" action={<Link to="/admin/reports" className="text-sm text-red-400 hover:underline">Reports</Link>}>
          <BarChart days={data.daily_sales} />
        </Panel>

        <Panel title="Best sellers">
          {data.best_selling.length === 0 ? (
            <p className="text-sm text-white/55 py-4">Your top products will show here after the first sales.</p>
          ) : (
            <ol className="divide-y divide-white/10 text-sm">
              {data.best_selling.map((b, i) => (
                <li key={b.product_id ?? i} className="py-2.5 flex gap-3">
                  <span className="text-white/45 w-4 tabular-nums">{i + 1}</span>
                  <span className="flex-1 truncate font-medium">{b.product_name}</span>
                  <span className="text-white/65 tabular-nums">{b.units_sold} sold</span>
                </li>
              ))}
            </ol>
          )}
        </Panel>

        <Panel title="Store at a glance">
          <dl className="grid grid-cols-2 gap-x-6 text-sm">
            {[
              ["Total received", formatINR(s.total_paid_revenue), "/admin/reports"],
              ["Products", `${s.active_products} live of ${s.total_products}`, "/admin/products"],
              ["Out of stock", s.out_of_stock_products, "/admin/inventory?filter=out_of_stock"],
              ["Low stock", s.low_stock_products, "/admin/inventory?filter=low_stock"],
              ...Object.entries(ORDER_STATUS).map(([key, { label }]) => [`${label} orders`, data.orders_by_status[key] || 0, `/admin/orders?status=${key}`]),
              ["All orders", s.total_orders, "/admin/orders?status=all"],
            ].map(([label, value, to]) => (
              <Link key={label} to={to} className="flex justify-between gap-3 py-2.5 border-b border-white/[0.07] hover:text-red-300">
                <dt className="text-white/60">{label}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </Link>
            ))}
          </dl>
        </Panel>
      </div>

      {openId && <OrderPanel key={openId} orderId={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}
