import React from "react";
import { useLang } from "../../i18n/LanguageContext";

// The device's own Marathi font is used here, so English visitors never download the Marathi one
const own = { fontFamily: '"Nirmala UI", "Noto Sans Devanagari", "Kohinoor Devanagari", sans-serif' };

export default function LanguageToggle({ className = "" }) {
  const { lang, setLang } = useLang();
  return (
    <div role="group" aria-label="Language / भाषा" className={`relative inline-grid grid-cols-2 items-center h-11 p-1 rounded-full bg-[#0a0a0a] border border-white/20 text-xs font-bold ${className}`}>
      <span aria-hidden="true" className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-white transition-transform duration-500 ease-lift ${lang === "mr" ? "translate-x-full" : ""}`} />
      {[["en", "EN"], ["mr", "मराठी"]].map(([code, label]) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={lang === code}
          onClick={() => setLang(code)}
          style={code === "mr" ? own : undefined}
          className={`relative h-full min-w-12 px-2 rounded-full transition-colors duration-300 cursor-pointer ${lang === code ? "text-black" : "text-white/75 hover:text-white"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
