import React from "react";
import { MessageCircle, Phone } from "lucide-react";
import Footer from "../Home/Footer";
import Navone from "../Home/Nav/Navone";
import { whatsappLink } from "../../lib/orders";
import ShopHeaderBar from "./ShopHeaderBar";
import { useLang } from "../../i18n/LanguageContext";

export const pill = "inline-flex items-center justify-center gap-2 rounded-full min-h-12 px-7 text-sm font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";
export const redPill = `${pill} bg-red-600 hover:bg-white hover:text-black text-white`;
export const linePill = `${pill} border border-white/25 hover:border-red-600 hover:text-red-400 text-white/85`;

export function ShopLayout({ backTo, backLabel, className, children }) {
  return (
    <div className="min-h-screen bg-black text-white">
      <Navone />
      <ShopHeaderBar backTo={backTo} backLabel={backLabel} />
      <main className={className}>{children}</main>
      <Footer />
    </div>
  );
}

/** A labelled input that shows its own error underneath. */
export function ShopField({ label, error, multiline, name, ...props }) {
  const Tag = multiline ? "textarea" : "input";
  const id = `field-${name}`;
  return (
    <div>
      <label htmlFor={id} className="text-sm text-white/75 block mb-2">{label}</label>
      <Tag
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
        className={`w-full bg-black border ${error ? "border-red-500" : "border-white/15"} focus:border-red-600 rounded-xl px-4 py-3 text-base sm:text-sm outline-none transition-colors resize-none`}
      />
      {error && <p id={`${id}-error`} className="text-sm text-red-400 mt-1.5">{error}</p>}
    </div>
  );
}

export function ContactButtons({ settings, message, className = "" }) {
  const { t } = useLang();
  if (!settings?.contact_number) return null;
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      <a href={whatsappLink(settings.contact_number, message)} target="_blank" rel="noreferrer" className={`${linePill} flex-1`}>
        <MessageCircle size={16} /> WhatsApp
      </a>
      <a href={`tel:${settings.contact_number.replace(/[^\d+]/g, "")}`} className={`${linePill} flex-1`}>
        <Phone size={16} /> {t("Call")}
      </a>
    </div>
  );
}

export function StoreClosed({ settings }) {
  const { t } = useLang();
  return (
    <div className="text-center py-16 px-6 border border-white/10 rounded-3xl bg-[#080808]">
      <p className="text-xl font-bold">{t("Our online store is closed right now")}</p>
      <p className="text-sm text-white/60 mt-2">{t("You can still visit the gym or contact us about any product.")}</p>
      <ContactButtons settings={settings} message={t("Hi ManFlag Fitness, I want to ask about a product.")} className="max-w-md mx-auto mt-6" />
    </div>
  );
}
