import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { shopMarathi } from "./shopMarathi";

const KEY = "manflag_lang";
const LanguageContext = createContext(null);

/** ?lang=mr in a shared link wins, then the visitor's last choice, then their phone's language. */
const firstLanguage = () => {
  const asked = new URLSearchParams(window.location.search).get("lang");
  if (asked === "mr" || asked === "en") return asked;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "mr" || saved === "en") return saved;
  } catch {
    // private browsing: fall through to the phone's language
  }
  return navigator.language?.toLowerCase().startsWith("mr") ? "mr" : "en";
};

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(firstLanguage);

  const setLang = useCallback((next) => {
    setLangState(next);
    // A shared ?lang= link must not bring the old language back on reload
    const url = new URL(window.location.href);
    if (url.searchParams.has("lang")) {
      url.searchParams.delete("lang");
      window.history.replaceState(window.history.state, "", url);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, lang);
    } catch {
      // private browsing: the choice lasts until the page is closed
    }
  }, [lang]);

  /** L("English", "मराठी") keeps both versions of a text side by side in the page. */
  const L = useCallback((en, mr) => (lang === "mr" ? mr : en), [lang]);

  /** t("Add {n}", { n: 2 }) looks a shop text up in shopMarathi.js; anything missing stays English. */
  const t = useCallback(
    (text, values = {}) => {
      const found = (lang === "mr" && shopMarathi[text]) || text;
      return Object.entries(values).reduce((out, [k, v]) => out.replaceAll(`{${k}}`, v), found);
    },
    [lang]
  );

  const value = useMemo(() => ({ lang, setLang, L, t }), [lang, setLang, L, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLang = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used within LanguageProvider");
  return ctx;
};
