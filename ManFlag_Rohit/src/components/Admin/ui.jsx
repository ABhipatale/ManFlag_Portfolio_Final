import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ImageOff, Minus, Plus, Search, X } from "lucide-react";
import { resolveImageUrl } from "../../api/shopApi";

/* Building blocks shared by every admin screen. Touch targets are at least 44px on phones. */

const BUTTONS = {
  primary: "bg-red-600 hover:bg-red-500 text-white",
  success: "bg-emerald-600 hover:bg-emerald-500 text-white",
  secondary: "bg-white/[0.08] hover:bg-white/[0.15] text-white",
  ghost: "text-white/70 hover:text-white hover:bg-white/[0.08]",
  danger: "border border-red-500/60 text-red-300 hover:bg-red-600 hover:text-white",
};
const BUTTON_SIZES = {
  sm: "min-h-10 px-3.5 text-[13px]",
  md: "min-h-11 px-5 text-sm",
  lg: "min-h-13 px-6 text-base",
};

export function Button({ as: Tag = "button", variant = "primary", size = "md", icon: Icon, busy, className = "", children, ...props }) {
  return (
    <Tag
      {...(Tag === "button" ? { type: "button" } : {})}
      {...props}
      {...(Tag === "button" ? { disabled: busy || props.disabled } : {})}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${BUTTONS[variant]} ${BUTTON_SIZES[size]} ${className}`}
    >
      {Icon && <Icon size={size === "lg" ? 20 : 17} className="shrink-0" />}
      {busy ? "Please wait…" : children}
    </Tag>
  );
}

export function IconButton({ as: Tag = "button", label, icon: Icon, className = "", ...props }) {
  return (
    <Tag
      {...(Tag === "button" ? { type: "button" } : {})}
      aria-label={label}
      title={label}
      {...props}
      className={`inline-flex items-center justify-center w-11 h-11 shrink-0 rounded-xl border border-white/12 text-white/70 hover:text-white hover:border-white/40 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${className}`}
    >
      <Icon size={18} />
    </Tag>
  );
}

export const inputClass =
  "w-full min-h-11 bg-black border border-white/15 rounded-xl px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-white/35 outline-none focus:border-red-500 transition-colors";

/** Label, control and hint tied together. Pass the control as a function of its id. */
export function Field({ label, hint, className = "", children }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[13px] font-medium text-white/75 mb-1.5">
        {label}
      </label>
      {children(id)}
      {hint && <p className="text-xs text-white/50 mt-1.5">{hint}</p>}
    </div>
  );
}

export function TextField({ label, hint, className, multiline, prefix, ...props }) {
  const Tag = multiline ? "textarea" : "input";
  return (
    <Field label={label} hint={hint} className={className}>
      {(id) => (
        <div className="relative">
          {prefix && <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-white/50">{prefix}</span>}
          <Tag id={id} {...props} className={`${inputClass} ${prefix ? "pl-8" : ""}`} />
        </div>
      )}
    </Field>
  );
}

export function SelectField({ label, hint, className, children, ...props }) {
  return (
    <Field label={label} hint={hint} className={className}>
      {(id) => (
        <select id={id} {...props} className={inputClass}>
          {children}
        </select>
      )}
    </Field>
  );
}

export function SearchInput({ value, onChange, placeholder, className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/45" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={`${inputClass} pl-10 bg-[#0e0e0e]`}
      />
    </div>
  );
}

export function Switch({ checked, onChange, label, hideLabel, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-3 min-h-11 text-sm text-white/85 cursor-pointer disabled:opacity-50"
    >
      <span className={`w-11 h-6 rounded-full p-0.5 transition-colors ${checked ? "bg-emerald-500" : "bg-white/20"}`}>
        <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : ""}`} />
      </span>
      {!hideLabel && label}
    </button>
  );
}

export function Stepper({ value, onChange, min = 1, max = 9999, label = "Quantity" }) {
  const set = (next) => onChange(Math.min(max, Math.max(min, next)));
  return (
    <div className="inline-flex items-center rounded-xl border border-white/15 bg-black">
      <button type="button" aria-label={`Decrease ${label}`} onClick={() => set(value - 1)} disabled={value <= min} className="w-10 h-10 flex items-center justify-center text-white/80 hover:bg-white/10 rounded-l-xl disabled:opacity-30 cursor-pointer">
        <Minus size={15} />
      </button>
      <span className="min-w-8 text-center text-sm font-bold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" aria-label={`Increase ${label}`} onClick={() => set(value + 1)} disabled={value >= max} className="w-10 h-10 flex items-center justify-center text-white/80 hover:bg-white/10 rounded-r-xl disabled:opacity-30 cursor-pointer">
        <Plus size={15} />
      </button>
    </div>
  );
}

const TONES = {
  green: "bg-emerald-500/15 text-emerald-300",
  amber: "bg-amber-400/15 text-amber-300",
  red: "bg-red-500/20 text-red-300",
  blue: "bg-sky-400/15 text-sky-300",
  violet: "bg-violet-400/20 text-violet-300",
  gray: "bg-white/10 text-white/65",
};

export function Badge({ tone = "gray", children }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function StatusBadge({ map, value }) {
  const status = map[value] || { label: value, tone: "gray" };
  return <Badge tone={status.tone}>{status.label}</Badge>;
}

/** Filter chips. Each option is [key, label, count?]. */
export function Tabs({ options, value, onChange, label = "Filter" }) {
  return (
    <div role="group" aria-label={label} className="flex gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 pb-1 [scrollbar-width:none]">
      {options.map(([key, text, count]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`shrink-0 min-h-10 px-4 rounded-xl text-[13px] font-semibold transition-colors cursor-pointer ${
            value === key ? "bg-white text-black" : "bg-white/[0.07] text-white/70 hover:text-white hover:bg-white/[0.12]"
          }`}
        >
          {text}
          {count > 0 && <span className={`ml-2 tabular-nums ${value === key ? "text-black/55" : "text-white/50"}`}>{count}</span>}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({ title, text, children }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div>
        <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight">{title}</h1>
        {text && <p className="text-sm text-white/55 mt-0.5">{text}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, action, className = "", children }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-white/10 bg-[#0e0e0e] p-4 sm:p-5 ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="text-base font-bold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, sub, tone = "text-white" }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0e0e0e] p-4 min-w-0">
      <p className="text-[13px] text-white/60">{label}</p>
      <p className={`text-xl sm:text-2xl font-extrabold tabular-nums mt-1 truncate ${tone}`}>{value}</p>
      {sub && <p className="text-xs text-white/50 mt-1">{sub}</p>}
    </div>
  );
}

export function Thumb({ url, className = "w-12 h-12" }) {
  const src = resolveImageUrl(url);
  return (
    <div className={`${className} rounded-xl bg-white/[0.06] overflow-hidden shrink-0 flex items-center justify-center text-white/25`}>
      {src ? <img src={src} alt="" loading="lazy" className="w-full h-full object-cover" /> : <ImageOff size={18} />}
    </div>
  );
}

/** Loading, error and empty states for a list, so no screen is ever silently blank. */
export function ListState({ loading, error, onRetry, empty, children }) {
  if (loading) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label="Loading">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 rounded-2xl bg-white/[0.05] animate-pulse" />
        ))}
      </div>
    );
  }
  if (error) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/[0.06] p-8 text-center space-y-4">
        <p className="text-sm text-red-200">{error}</p>
        <Button variant="secondary" onClick={onRetry}>Try again</Button>
      </div>
    );
  }
  if (empty) {
    return (
      <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center space-y-1">
        <p className="font-semibold">{empty.title}</p>
        {empty.text && <p className="text-sm text-white/55">{empty.text}</p>}
        {empty.action && <div className="pt-4">{empty.action}</div>}
      </div>
    );
  }
  return children;
}

export function Pager({ page, onPage }) {
  if (!page || page.last_page <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3 pt-2 text-sm text-white/65">
      <IconButton label="Previous page" icon={ChevronLeft} disabled={page.current_page <= 1} onClick={() => onPage(page.current_page - 1)} />
      <span className="tabular-nums">Page {page.current_page} of {page.last_page}</span>
      <IconButton label="Next page" icon={ChevronRight} disabled={page.current_page >= page.last_page} onClick={() => onPage(page.current_page + 1)} />
    </div>
  );
}

const MODAL_WIDTHS = { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-3xl" };

/** Dialog on desktop, bottom sheet on phones. Closes with Esc and keeps keyboard focus inside. */
export function Modal({ title, subtitle, onClose, size = "md", footer, children }) {
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  const titleId = useId();
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const previous = document.activeElement;
    const panel = panelRef.current;
    if (!panel.contains(document.activeElement)) panel.focus();
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = "hidden";

    const onKey = (e) => {
      if (!panel.contains(document.activeElement) && document.activeElement !== document.body) return;
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current();
      } else if (e.key === "Tab") {
        const items = panel.querySelectorAll("a[href],button:not([disabled]),input:not([disabled]),select,textarea");
        if (!items.length) return;
        const edge = e.shiftKey ? items[0] : items[items.length - 1];
        if (document.activeElement === edge || document.activeElement === panel) {
          e.preventDefault();
          (e.shiftKey ? items[items.length - 1] : items[0]).focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-black/75 flex items-end sm:items-center justify-center sm:p-4 text-white" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`w-full ${MODAL_WIDTHS[size]} max-h-[92dvh] flex flex-col bg-[#111] border border-white/12 rounded-t-3xl sm:rounded-2xl outline-none`}
      >
        <div className="flex items-start justify-between gap-4 pl-5 pr-3 pt-3 pb-3 border-b border-white/10">
          <div className="min-w-0 pt-1.5">
            <h2 id={titleId} className="text-lg font-bold leading-tight">{title}</h2>
            {subtitle && <div className="text-sm text-white/55 mt-0.5">{subtitle}</div>}
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl text-white/60 hover:text-white hover:bg-white/10 cursor-pointer">
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-2 px-5 py-3 border-t border-white/10 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>
        )}
      </div>
    </div>,
    document.body
  );
}
