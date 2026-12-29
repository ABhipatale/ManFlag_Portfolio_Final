import React, { useState } from "react";
import { X, CheckCircle2 } from "lucide-react";
import { submitProductInquiry } from "../../api/shopApi";

export default function InquiryModal({ product, variant = null, onClose }) {
  const [form, setForm] = useState({
    customer_name: "",
    customer_phone: "",
    message: "",
  });
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [inquiryRef, setInquiryRef] = useState("");

  if (!product) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("loading");
    setError("");
    try {
      const res = await submitProductInquiry({
        customer_name: form.customer_name,
        customer_phone: form.customer_phone,
        product_id: product.id,
        product_variant_id: variant?.id ?? null,
        product_name: product.name,
        variant_label: variant?.label ?? null,
        message: form.message,
      });
      setInquiryRef(res.data.inquiry_number);
      setStatus("success");
    } catch (err) {
      setStatus("error");
      if (err?.errors) {
        const first = Object.values(err.errors).flat()[0];
        setError(first || err.message || "Please check your details.");
      } else {
        setError(err?.message || "Failed to submit inquiry.");
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#0d0d0d] border border-white/15 rounded-3xl p-6 sm:p-8 text-white relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inquiry modal"
          className="absolute top-5 right-5 w-9 h-9 rounded-full border border-white/15 hover:bg-red-600 hover:border-red-600 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>

        {status === "success" ? (
          <div className="py-8 text-center space-y-4">
            <CheckCircle2 size={44} className="text-emerald-400 mx-auto" />
            <h3 className="text-2xl font-bold">Inquiry Submitted</h3>
            <p className="text-sm text-white/65">
              Thank you! Our team at ManFlag Fitness will contact you shortly.
            </p>
            <div className="inline-block bg-white/5 border border-white/15 rounded-xl px-4 py-2 text-xs font-mono tracking-widest text-red-400">
              Ref: {inquiryRef}
            </div>
            <div>
              <button
                type="button"
                onClick={onClose}
                className="mt-4 bg-white text-black hover:bg-red-600 hover:text-white rounded-full px-8 py-3 text-xs font-bold uppercase tracking-[0.2em] transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="text-[10px] font-mono uppercase tracking-[0.26em] text-red-500 font-semibold mb-2">
              Product Inquiry
            </p>
            <h3 className="text-2xl font-bold pr-8">{product.name}</h3>
            {variant && (
              <p className="text-xs text-white/60 mt-1">
                Variant: <span className="text-white">{variant.label}</span>
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 block mb-2">
                  Your Name *
                </label>
                <input
                  required
                  type="text"
                  value={form.customer_name}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, customer_name: e.target.value }))
                  }
                  placeholder="Enter your name"
                  className="w-full bg-black border border-white/15 focus:border-red-600 rounded-xl px-4 py-3 text-sm outline-none transition-colors"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 block mb-2">
                  Mobile Number *
                </label>
                <input
                  required
                  type="tel"
                  value={form.customer_phone}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, customer_phone: e.target.value }))
                  }
                  placeholder="e.g. 9876543210"
                  className="w-full bg-black border border-white/15 focus:border-red-600 rounded-xl px-4 py-3 text-sm outline-none transition-colors"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-[0.22em] text-white/55 block mb-2">
                  Message *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.message}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, message: e.target.value }))
                  }
                  placeholder="Ask about availability, flavours, pricing, or pickup timing..."
                  className="w-full bg-black border border-white/15 focus:border-red-600 rounded-xl px-4 py-3 text-sm outline-none transition-colors resize-none"
                />
              </div>

              {error && (
                <p className="text-xs text-red-400 bg-red-600/10 border border-red-600/30 rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={status === "loading"}
                className="w-full bg-red-600 hover:bg-white hover:text-black text-white rounded-full py-3.5 text-xs font-bold uppercase tracking-[0.22em] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {status === "loading" ? "Sending..." : "Submit Inquiry"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
