import React from "react";
import { formatINR } from "../../api/shopApi";

/** Daily sales bars. Hover, focus or tap a bar to read the exact day. */
export default function BarChart({ days }) {
  const max = Math.max(1, ...days.map((d) => d.sales));
  const best = days.reduce((a, b) => (b.sales > a.sales ? b : a), days[0]);
  const labelEvery = Math.ceil(days.length / 8);

  if (!best || best.sales <= 0) {
    return <p className="text-sm text-white/55 py-10 text-center">No payments received in this period yet.</p>;
  }

  return (
    <div>
      <p className="text-xs text-white/55 mb-10">Best day: {best.label}, {formatINR(best.sales)}</p>
      <div className="h-40 flex items-end gap-[3px] sm:gap-1.5 border-b border-white/15">
        {days.map((d) => (
          <div key={d.date} tabIndex={0} aria-label={`${d.label}: ${formatINR(d.sales)}, ${d.orders} orders`} className="group relative flex-1 h-full flex items-end outline-none">
            <div className={`w-full rounded-t-[4px] transition-colors ${d.sales > 0 ? "bg-red-600 group-hover:bg-red-400 group-focus:bg-red-400" : "bg-white/10"}`} style={{ height: d.sales > 0 ? `${Math.max(3, (d.sales / max) * 100)}%` : "2px" }} />
            <div className="hidden group-hover:block group-focus:block absolute bottom-full left-1/2 -translate-x-1/2 mb-1 z-10 bg-white text-black text-xs rounded-lg px-2.5 py-1.5 whitespace-nowrap pointer-events-none">
              <strong>{formatINR(d.sales)}</strong> · {d.label}
            </div>
          </div>
        ))}
      </div>
      <div className="flex gap-[3px] sm:gap-1.5 mt-2" aria-hidden="true">
        {days.map((d, i) => (
          <span key={d.date} className="flex-1 min-w-0 text-[11px] text-white/50 whitespace-nowrap">{i % labelEvery === 0 && i <= days.length - labelEvery ? d.label : ""}</span>
        ))}
      </div>
    </div>
  );
}
