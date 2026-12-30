import React, { useEffect, useRef, useState } from "react";
import { X, CheckCircle2 } from "lucide-react";
import { submitProductInquiry } from "../../api/shopApi";
import { isMobileNumber, rememberedCustomer } from "../../lib/customer";
import { errorText } from "../../lib/orders";
import { redPill, ShopField } from "./shopUi";
import { useLang } from "../../i18n/LanguageContext";
import { serverText } from "../../i18n/serverText";

export default function InquiryModal({ product, variant = null, onClose }) {
  const { t } = useLang();
  const [saved] = useState(rememberedCustomer);
  const [form, setForm] = useState({ customer_name: saved.name || "", customer_phone: saved.phone || "", customer_email: "", message: "" });
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState("");
  const panelRef = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    panelRef.current.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
    // Only when the dialog opens and closes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const bind = (name) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: (e) => {
      setForm((f) => ({ ...f, [name]: e.target.value }));
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    },
  });

  const submit = async (e) => {
    e.preventDefault();
    setProblem("");
    if (!isMobileNumber(form.customer_phone)) {
      setErrors({ customer_phone: t("Please enter a valid 10-digit mobile number.") });
      return;
    }
    setBusy(true);
    try {
      const res = await submitProductInquiry({
        ...form,
        product_id: product.id,
        product_variant_id: variant?.id ?? null,
        product_name: product.name,
        variant_label: variant?.label ?? null,
      });
      setReference(res.data.inquiry_number);
    } catch (err) {
      const fieldErrors = Object.fromEntries(Object.entries(err?.errors || {}).filter(([k]) => k in form).map(([k, v]) => [k, serverText(t, v[0])]));
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setProblem(serverText(t, errorText(err, "Your question could not be sent. Please try again.")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/80 flex items-end sm:items-center justify-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="inquiry-title"
        tabIndex={-1}
        data-lenis-prevent
        className="w-full max-w-lg max-h-[92dvh] overflow-y-auto bg-[#0d0d0d] border border-white/15 rounded-t-3xl sm:rounded-3xl p-5 sm:p-8 text-white relative outline-none"
      >
        <button type="button" onClick={onClose} aria-label={t("Close")} className="absolute top-3 right-3 w-11 h-11 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer">
          <X size={18} />
        </button>

        {reference ? (
          <div className="py-8 text-center space-y-4">
            <CheckCircle2 size={44} className="text-emerald-400 mx-auto" />
            <h3 id="inquiry-title" className="text-2xl font-bold">{t("We have your question")}</h3>
            <p className="text-white/65">{t("The gym will contact you on your mobile number.")}</p>
            <p className="text-sm text-white/55">{t("Reference")}: {reference}</p>
            <button type="button" onClick={onClose} className={redPill}>{t("Done")}</button>
          </div>
        ) : (
          <>
            <h3 id="inquiry-title" className="text-2xl font-bold pr-10">{t("Ask about {name}", { name: product.name })}</h3>
            {variant && <p className="text-sm text-white/60 mt-1">{variant.label}</p>}
            <form onSubmit={submit} className="mt-6 space-y-5">
              <ShopField label={t("Your question")} multiline required rows={3} minLength={5} maxLength={1500} {...bind("message")} />
              <ShopField label={t("Your name")} required autoComplete="name" maxLength={255} {...bind("customer_name")} />
              <ShopField label={t("Mobile number")} required type="tel" inputMode="tel" autoComplete="tel" placeholder={t("10-digit number")} {...bind("customer_phone")} />
              <ShopField label={t("Email (optional)")} type="email" autoComplete="email" {...bind("customer_email")} />
              {problem && <p role="alert" className="text-sm text-red-300 bg-red-600/10 border border-red-600/40 rounded-xl px-4 py-3">{problem}</p>}
              <button type="submit" disabled={busy} className={`${redPill} w-full`}>{busy ? t("Sending…") : t("Send question")}</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
