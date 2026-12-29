import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { downloadReportCsv, fetchAdminReports } from "../../api/adminApi";
import { formatINR } from "../../api/shopApi";

export default function AdminReportsPage() {
  const [range, setRange] = useState("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (range === "custom" && (!from || !to)) return;
    setError("");
    const params = range === "custom" ? { range, from, to } : { range };
    fetchAdminReports(params)
      .then((res) => setReport(res.data))
      .catch((err) => setError(err?.message || "Failed to load report."));
  }, [range, from, to]);

  const maxUnits = Math.max(
    1,
    ...(report?.products?.best_selling || []).map((b) => Number(b.units_sold || 0))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Business Reports</h1>
          <p className="text-sm text-white/50">
            Compare order value, actual paid revenue, pending payments, and product movement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {["today", "week", "month", "custom"].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider border cursor-pointer ${
                range === r
                  ? "bg-red-600 border-red-600 text-white"
                  : "border-white/15 text-white/70 hover:border-white/40"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {range === "custom" && (
        <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl border border-white/10 bg-[#0e0e0e]">
          <label className="text-xs text-white/55 flex items-center gap-2">
            From
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="bg-black border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white" />
          </label>
          <label className="text-xs text-white/55 flex items-center gap-2">
            To
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="bg-black border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white" />
          </label>
        </div>
      )}

      {/* EXPORTS */}
      <div className="flex flex-wrap gap-2.5">
        {["sales", "orders", "products"].map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => downloadReportCsv(type)}
            className="inline-flex items-center gap-2 border border-white/15 hover:border-red-600 hover:text-red-400 rounded-full px-4 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer transition-colors"
          >
            <Download size={13} /> Export {type} CSV
          </button>
        ))}
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}

      {report && (
        <>
          <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-white/45">
            Period: {report.from} → {report.to}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-5">
              <p className="text-xs text-white/50">Paid Revenue</p>
              <p className="text-2xl font-extrabold text-emerald-400 mt-2">{formatINR(report.sales.paid_revenue)}</p>
              <p className="text-[11px] text-white/40 mt-1">Refunded: {formatINR(report.sales.refunded)}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-5">
              <p className="text-xs text-white/50">Outstanding Due</p>
              <p className="text-2xl font-extrabold text-amber-400 mt-2">{formatINR(report.sales.outstanding_payments)}</p>
              <p className="text-[11px] text-white/40 mt-1">Across unpaid / partial orders</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-5">
              <p className="text-xs text-white/50">Non-Cancelled Order Value</p>
              <p className="text-2xl font-extrabold mt-2">{formatINR(report.orders.order_value)}</p>
              <p className="text-[11px] text-white/40 mt-1">Cancelled: {report.orders.cancelled}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-5">
              <p className="text-xs text-white/50">Completed / Total Orders</p>
              <p className="text-2xl font-extrabold mt-2">{report.orders.completed} / {report.orders.total}</p>
              <p className="text-[11px] text-white/40 mt-1">Pending: {report.orders.pending}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-6">
              <h2 className="text-sm font-bold uppercase tracking-wider mb-5">Best-Selling Products</h2>
              {report.products.best_selling.length === 0 ? (
                <p className="text-xs text-white/45">No sales in this date range.</p>
              ) : (
                <div className="space-y-4">
                  {report.products.best_selling.map((b, i) => {
                    const pct = Math.max(6, Math.round((Number(b.units_sold) / maxUnits) * 100));
                    return (
                      <div key={i}>
                        <div className="flex justify-between text-sm mb-1.5">
                          <span className="font-medium truncate pr-3">{b.product_name}</span>
                          <span className="font-mono text-xs text-white/75 shrink-0">
                            {b.units_sold} sold · {formatINR(b.total_value)}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full bg-red-600 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-6">
              <h2 className="text-sm font-bold uppercase tracking-wider mb-4">
                Slow-Moving Active Products
              </h2>
              {report.products.slow_moving.length === 0 ? (
                <p className="text-xs text-emerald-400">Every active product had sales in this period.</p>
              ) : (
                <div className="divide-y divide-white/10 text-sm">
                  {report.products.slow_moving.map((p) => (
                    <div key={p.id} className="py-2.5 flex justify-between">
                      <span>{p.name}</span>
                      <span className="font-mono text-xs text-white/55">{p.available_stock} in stock</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
