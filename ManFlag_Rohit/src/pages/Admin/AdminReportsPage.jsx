import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { downloadReportCsv, fetchAdminReports } from "../../api/adminApi";
import { formatINR } from "../../api/shopApi";

export default function AdminReportsPage() {
  const [range, setRange] = useState("month");
  const [report, setReport] = useState(null);

  useEffect(() => {
    fetchAdminReports({ range }).then((res) => setReport(res.data));
  }, [range]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Business Reports</h1>
          <p className="text-sm text-white/50">Real sales, payments, and product movement reports.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {["today", "week", "month"].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider border cursor-pointer ${
                range === r ? "bg-red-600 border-red-600 text-white" : "border-white/15 text-white/70"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* EXPORTS */}
      <div className="flex flex-wrap gap-3">
        {["sales", "orders", "products"].map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => downloadReportCsv(type)}
            className="inline-flex items-center gap-2 border border-white/15 hover:border-red-600 rounded-full px-4 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer"
          >
            <Download size={13} /> Export {type} CSV
          </button>
        ))}
      </div>

      {report && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-5">
              <p className="text-xs text-white/50">Paid Revenue</p>
              <p className="text-2xl font-extrabold text-emerald-400 mt-2">{formatINR(report.sales.paid_revenue)}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-5">
              <p className="text-xs text-white/50">Outstanding Payments</p>
              <p className="text-2xl font-extrabold text-amber-400 mt-2">{formatINR(report.sales.outstanding_payments)}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-5">
              <p className="text-xs text-white/50">Orders Value</p>
              <p className="text-2xl font-extrabold mt-2">{formatINR(report.orders.order_value)}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-5">
              <p className="text-xs text-white/50">Completed / Total Orders</p>
              <p className="text-2xl font-extrabold mt-2">{report.orders.completed} / {report.orders.total}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-6">
              <h2 className="text-sm font-bold uppercase tracking-wider mb-4">Best-Selling Products</h2>
              {report.products.best_selling.length === 0 ? (
                <p className="text-xs text-white/45">No sales in this range.</p>
              ) : (
                <div className="divide-y divide-white/10 text-sm">
                  {report.products.best_selling.map((b, i) => (
                    <div key={i} className="py-2.5 flex justify-between">
                      <span>{b.product_name}</span>
                      <span className="font-mono text-xs">{b.units_sold} sold · {formatINR(b.total_value)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-6">
              <h2 className="text-sm font-bold uppercase tracking-wider mb-4">Slow-Moving Active Products</h2>
              {report.products.slow_moving.length === 0 ? (
                <p className="text-xs text-white/45">None in this range.</p>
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
