import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Package,
  AlertTriangle,
  ShoppingCart,
  IndianRupee,
  MessageSquare,
  CheckCircle2,
  Clock,
  Plus,
  Warehouse,
  ArrowRight,
} from "lucide-react";
import { fetchDashboard } from "../../api/adminApi";
import { formatINR } from "../../api/shopApi";

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchDashboard()
      .then((res) => setData(res.data))
      .catch((err) => setError(err?.message || "Failed to load dashboard."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 animate-pulse">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-white/5 border border-white/10" />
        ))}
      </div>
    );
  }
  if (error || !data) {
    return <p className="text-sm text-red-400">{error || "No data available."}</p>;
  }

  const {
    summary,
    recent_orders,
    recent_inquiries,
    low_stock_alerts,
    best_selling,
    orders_by_status,
    daily_sales,
  } = data;
  const maxSale = Math.max(1, ...daily_sales.map((d) => Number(d.sales || 0)));
  const total14DaySales = daily_sales.reduce((sum, d) => sum + Number(d.sales || 0), 0);

  const cards = [
    {
      label: "Total Paid Revenue",
      value: formatINR(summary.total_paid_revenue),
      sub: `Pending due: ${formatINR(summary.pending_payment)}`,
      Icon: IndianRupee,
      accent: "text-emerald-400",
      to: "/admin/reports",
    },
    {
      label: "Today's Sales",
      value: formatINR(summary.today_sales),
      sub: `${summary.today_orders} order${summary.today_orders === 1 ? "" : "s"} today`,
      Icon: IndianRupee,
      accent: "text-red-500",
      to: "/admin/orders",
    },
    {
      label: "Monthly Sales",
      value: formatINR(summary.monthly_sales),
      sub: `Order value: ${formatINR(summary.order_value)}`,
      Icon: CheckCircle2,
      accent: "text-emerald-400",
      to: "/admin/reports",
    },
    {
      label: "Pending Orders",
      value: summary.pending_orders,
      sub: `${summary.completed_orders} completed · ${summary.cancelled_orders} cancelled`,
      Icon: Clock,
      accent: summary.pending_orders > 0 ? "text-amber-400" : "text-white",
      to: "/admin/orders?status=pending_confirmation",
    },
    {
      label: "Total Orders",
      value: summary.total_orders,
      sub: "Tap to manage pickup queue",
      Icon: ShoppingCart,
      accent: "text-white",
      to: "/admin/orders",
    },
    {
      label: "Total Products",
      value: summary.total_products,
      sub: `${summary.active_products} active in store`,
      Icon: Package,
      accent: "text-white",
      to: "/admin/products",
    },
    {
      label: "Stock Alerts",
      value: summary.low_stock_products + summary.out_of_stock_products,
      sub: `${summary.low_stock_products} low · ${summary.out_of_stock_products} out`,
      Icon: AlertTriangle,
      accent:
        summary.low_stock_products + summary.out_of_stock_products > 0
          ? "text-amber-400"
          : "text-emerald-400",
      to: "/admin/inventory?filter=low_stock",
    },
    {
      label: "Product Inquiries",
      value: summary.total_inquiries,
      sub: `${summary.new_inquiries} new waiting reply`,
      Icon: MessageSquare,
      accent: summary.new_inquiries > 0 ? "text-red-400" : "text-white",
      to: "/admin/inquiries?status=new",
    },
  ];

  return (
    <div className="space-y-6">
      {/* HEADER + QUICK ACTIONS */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Dashboard Overview
          </h1>
          <p className="text-sm text-white/50 mt-1">
            Tap any card below to jump straight into that task.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/products?new=1"
            className="inline-flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] transition-colors"
          >
            <Plus size={14} /> Add Product
          </Link>
          <Link
            to="/admin/orders?new=1"
            className="inline-flex items-center gap-1.5 bg-white text-black hover:bg-red-600 hover:text-white rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] transition-colors"
          >
            <ShoppingCart size={13} /> New Walk-In Order
          </Link>
          <Link
            to="/admin/inventory?filter=low_stock"
            className="inline-flex items-center gap-1.5 border border-white/15 hover:border-amber-400 hover:text-amber-300 text-white/80 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] transition-colors"
          >
            <Warehouse size={13} /> Restock Alerts
          </Link>
        </div>
      </div>

      {/* CLICKABLE KPI GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map(({ label, value, sub, Icon, accent, to }) => (
          <Link
            key={label}
            to={to}
            className="group rounded-2xl border border-white/10 hover:border-red-600/50 bg-[#0e0e0e] hover:bg-[#121212] p-5 space-y-2.5 transition-all"
          >
            <div className="flex items-center justify-between text-white/55">
              <span className="text-xs font-medium">{label}</span>
              <Icon size={17} className={accent} />
            </div>
            <p className={`text-2xl font-extrabold ${accent}`}>{value}</p>
            <div className="flex items-center justify-between text-[11px] text-white/45">
              <span>{sub}</span>
              <ArrowRight
                size={12}
                className="opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 text-red-500 transition-all"
              />
            </div>
          </Link>
        ))}
      </div>

      {/* CHARTS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-2xl border border-white/10 bg-[#0e0e0e] p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider">
                Daily Paid Sales (Last 14 Days)
              </h2>
              <p className="text-xs text-white/45 mt-0.5">
                14-day total:{" "}
                <span className="text-emerald-400 font-semibold">
                  {formatINR(total14DaySales)}
                </span>
              </p>
            </div>
            <Link to="/admin/reports" className="text-xs text-red-500 hover:underline">
              Full Report
            </Link>
          </div>

          <div className="h-48 flex items-end gap-2">
            {daily_sales.map((d) => {
              const pct = Math.max(4, Math.round((Number(d.sales) / maxSale) * 100));
              return (
                <div
                  key={d.date}
                  className="flex-1 flex flex-col items-center gap-2 group h-full justify-end relative"
                >
                  <div className="opacity-0 group-hover:opacity-100 absolute -top-7 bg-black border border-white/20 text-[10px] font-mono px-2 py-0.5 rounded whitespace-nowrap pointer-events-none z-10">
                    {formatINR(d.sales)}
                  </div>
                  <div
                    title={`${d.label}: ${formatINR(d.sales)} (${d.orders} orders)`}
                    className={`w-full rounded-t-md transition-colors ${
                      d.sales > 0 ? "bg-red-600 group-hover:bg-white" : "bg-white/10"
                    }`}
                    style={{ height: `${d.sales > 0 ? pct : 4}%` }}
                  />
                  <span className="text-[9px] font-mono text-white/40 truncate max-w-full">
                    {d.label.split(" ")[0]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-white/10 bg-[#0e0e0e] p-6">
          <h2 className="text-sm font-bold uppercase tracking-wider mb-5">
            Orders by Status
          </h2>
          <div className="space-y-3.5 text-sm">
            {[
              ["pending_confirmation", "Pending Confirmation", "bg-amber-400"],
              ["confirmed", "Confirmed", "bg-blue-400"],
              ["ready_for_pickup", "Ready for Pickup", "bg-purple-400"],
              ["completed", "Completed", "bg-emerald-400"],
              ["cancelled", "Cancelled", "bg-white/30"],
            ].map(([key, label, barColor]) => {
              const count = Number(orders_by_status?.[key] || 0);
              const pct =
                summary.total_orders > 0
                  ? Math.round((count / summary.total_orders) * 100)
                  : 0;
              return (
                <Link
                  key={key}
                  to={`/admin/orders?status=${key}`}
                  className="block group"
                >
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-white/75 group-hover:text-white transition-colors">
                      {label}
                    </span>
                    <span className="font-mono text-white">{count}</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full ${barColor} transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* TABLES ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider">Recent Orders</h2>
            <Link to="/admin/orders" className="text-xs text-red-500 hover:underline">
              View All
            </Link>
          </div>
          {recent_orders.length === 0 ? (
            <p className="text-xs text-white/45 py-6">
              No orders yet. Orders placed from <span className="text-white/75">/shop</span> or via{" "}
              <span className="text-white/75">New Walk-In Order</span> appear here.
            </p>
          ) : (
            <div className="divide-y divide-white/10 text-sm">
              {recent_orders.map((o) => (
                <Link
                  key={o.id}
                  to="/admin/orders"
                  className="py-3 flex items-center justify-between gap-3 hover:bg-white/[0.02] -mx-2 px-2 rounded-lg"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-red-400">{o.order_number}</p>
                    <p className="font-semibold truncate">{o.customer_name}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold">{formatINR(o.total_amount)}</p>
                    <p className="text-[10px] uppercase tracking-wider text-white/50">
                      {String(o.order_status).replace(/_/g, " ")}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Low &amp; Out of Stock
            </h2>
            <Link
              to="/admin/inventory?filter=low_stock"
              className="text-xs text-red-500 hover:underline"
            >
              Restock Now
            </Link>
          </div>
          {low_stock_alerts.length === 0 ? (
            <p className="text-xs text-emerald-400 py-6">All products are well stocked.</p>
          ) : (
            <div className="divide-y divide-white/10 text-sm">
              {low_stock_alerts.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{p.name}</p>
                    <p className="text-[11px] font-mono text-white/45">{p.sku}</p>
                  </div>
                  <Link
                    to="/admin/inventory"
                    className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold ${
                      p.available_stock <= 0
                        ? "bg-red-600/20 text-red-400"
                        : "bg-amber-500/20 text-amber-400"
                    }`}
                  >
                    {p.available_stock <= 0 ? "OUT" : `${p.available_stock} left`}
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-6">
          <h2 className="text-sm font-bold uppercase tracking-wider mb-4">
            Best-Selling Products
          </h2>
          {best_selling.length === 0 ? (
            <p className="text-xs text-white/45 py-6">Sales rankings appear once orders are placed.</p>
          ) : (
            <div className="divide-y divide-white/10 text-sm">
              {best_selling.map((b, i) => (
                <div key={i} className="py-3 flex items-center justify-between gap-3">
                  <span className="truncate">{b.product_name}</span>
                  <span className="text-xs font-mono text-white/75 shrink-0">
                    {b.units_sold} sold · {formatINR(b.total_value)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider">Recent Inquiries</h2>
            <Link to="/admin/inquiries" className="text-xs text-red-500 hover:underline">
              View All
            </Link>
          </div>
          {recent_inquiries.length === 0 ? (
            <p className="text-xs text-white/45 py-6">No inquiries yet.</p>
          ) : (
            <div className="divide-y divide-white/10 text-sm">
              {recent_inquiries.map((inq) => (
                <div key={inq.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{inq.customer_name}</p>
                    <p className="text-xs text-white/50 truncate">{inq.product_name}</p>
                  </div>
                  <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded-full bg-white/10 text-white/75">
                    {inq.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
