import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Download } from "lucide-react";
import { downloadReportCsv, fetchAdminReports } from "../../api/adminApi";
import { formatINR } from "../../api/shopApi";
import BarChart from "../../components/Admin/BarChart";
import { Button, ListState, PageHeader, Panel, Stat, Tabs, TextField } from "../../components/Admin/ui";
import { useFeedback } from "../../context/AdminFeedbackContext";
import { useAdminData } from "../../hooks/useAdminData";
import { methodLabel } from "../../lib/orders";

const RANGES = [["today", "Today"], ["yesterday", "Yesterday"], ["week", "Last 7 days"], ["month", "This month"], ["last_month", "Last month"], ["custom", "Choose dates"]];
const day = (value) => new Date(`${value}T00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function AdminReportsPage() {
  const { fail } = useFeedback();
  const [range, setRange] = useState("month");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const ready = range !== "custom" || (from && to && from <= to);
  const params = range === "custom" ? { range, from, to } : { range };
  const { data, error, loading, reload } = useAdminData(
    () => (ready ? fetchAdminReports(params).then((r) => r.data) : Promise.resolve(null)),
    ready ? JSON.stringify(params) : "waiting"
  );

  const download = (type) => downloadReportCsv(type, params).catch((err) => fail(err.message));
  const topUnits = Math.max(1, ...(data?.products.best_selling || []).map((b) => Number(b.units_sold)));

  return (
    <div className="space-y-5">
      <PageHeader title="Reports" text={data ? (data.from === data.to ? day(data.from) : `${day(data.from)} to ${day(data.to)}`) : undefined} />
      <Tabs label="Period" value={range} onChange={setRange} options={RANGES} />
      {range === "custom" && (
        <div className="grid grid-cols-2 gap-3 max-w-md">
          <TextField label="From" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
          <TextField label="To" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
        </div>
      )}

      <ListState loading={loading} error={error} onRetry={reload} empty={!data && { title: from && to && from > to ? "The From date must be before the To date" : "Choose both dates to see the report" }}>
        {data && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Stat label="Money received" tone="text-emerald-300" value={formatINR(data.sales.paid_revenue)} sub={data.sales.refunded > 0 ? `After ${formatINR(data.sales.refunded)} refunds` : "Payments minus refunds"} />
              <Stat label="Order value" value={formatINR(data.orders.order_value)} sub={`${formatINR(data.orders.completed_value)} handed over`} />
              <Stat label="Orders" value={data.orders.total} sub={`${data.orders.counter} at counter, ${data.orders.total - data.orders.counter} others`} />
              <Stat label="To collect (all dates)" tone={data.sales.outstanding_payments > 0 ? "text-amber-300" : undefined} value={formatINR(data.sales.outstanding_payments)} sub={<Link to="/admin/orders?status=due" className="underline underline-offset-4">See who has to pay</Link>} />
            </div>

            <div className="grid lg:grid-cols-[2fr_1fr] gap-4">
              <Panel title="Money received per day"><BarChart days={data.sales.daily} /></Panel>
              <div className="space-y-4">
                <Panel title="How customers paid">
                  <Rows empty="No payments in this period." rows={Object.entries(data.sales.by_method).map(([m, amount]) => [methodLabel(m), formatINR(amount)])} />
                </Panel>
                <Panel title="Orders by status">
                  <Rows rows={[["New", data.orders.pending], ["Confirmed", data.orders.confirmed], ["Ready", data.orders.ready], ["Completed", data.orders.completed], ["Cancelled", data.orders.cancelled]]} />
                </Panel>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <Panel title="Best sellers">
                {data.products.best_selling.length === 0 ? <p className="text-sm text-white/55">No sales in this period.</p> : (
                  <ul className="space-y-3.5">
                    {data.products.best_selling.map((b, i) => (
                      <li key={b.product_id ?? i} className="text-sm">
                        <div className="flex justify-between gap-3 mb-1.5">
                          <span className="font-medium truncate">{b.product_name}</span>
                          <span className="text-white/65 tabular-nums shrink-0">{b.units_sold} sold · {formatINR(b.total_value)}</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-red-600" style={{ width: `${(b.units_sold / topUnits) * 100}%` }} /></div>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
              <Panel title="Not sold in this period">
                <Rows empty="Every product sold at least once." rows={data.products.slow_moving.map((p) => [p.name, `${p.available_stock} left`])} />
              </Panel>
              <Panel title="Stock right now">
                <Rows rows={[["Units in shop", data.products.stock_units], ["Worth at selling price", formatINR(data.products.stock_value)], ["Low stock", data.products.low_stock_count], ["Out of stock", data.products.out_of_stock_count]]} />
              </Panel>
              <Panel title="Download for Excel">
                <div className="grid sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-2">
                  <Button variant="secondary" icon={Download} onClick={() => download("sales")}>Payments</Button>
                  <Button variant="secondary" icon={Download} onClick={() => download("orders")}>Orders</Button>
                  <Button variant="secondary" icon={Download} onClick={() => download("products")}>Stock</Button>
                </div>
                <p className="text-xs text-white/50 mt-3">Payments and orders use the dates above. Stock is as of now.</p>
              </Panel>
            </div>
          </div>
        )}
      </ListState>
    </div>
  );
}

function Rows({ rows, empty }) {
  if (rows.length === 0) return <p className="text-sm text-white/55">{empty}</p>;
  return (
    <dl className="divide-y divide-white/10 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="py-2.5 first:pt-0 last:pb-0 flex justify-between gap-4">
          <dt className="text-white/70 truncate">{label}</dt>
          <dd className="font-semibold tabular-nums shrink-0">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
