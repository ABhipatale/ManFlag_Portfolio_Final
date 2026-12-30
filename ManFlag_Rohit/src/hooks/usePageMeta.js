import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useLang } from "../i18n/LanguageContext";

const setTag = (selector, tag, attributes) => {
  const existing = document.head.querySelector(selector);
  const el = existing || document.head.appendChild(document.createElement(tag));
  const before = Object.fromEntries(Object.keys(attributes).map((k) => [k, el.getAttribute(k)]));
  Object.entries(attributes).forEach(([k, v]) => el.setAttribute(k, v));
  return () => (existing ? Object.entries(before).forEach(([k, v]) => (v === null ? el.removeAttribute(k) : el.setAttribute(k, v))) : el.remove());
};

/**
 * Title, description, canonical link and structured data for a page.
 * Everything is put back on leaving, so the next page starts clean.
 */
export function usePageMeta({ title, description, structuredData, noindex }) {
  const { pathname } = useLocation();
  const { lang } = useLang();
  const json = structuredData ? JSON.stringify(structuredData) : "";

  useEffect(() => {
    const previousTitle = document.title;
    document.title = title;
    const undo = [setTag('link[rel="canonical"]', "link", { rel: "canonical", href: window.location.origin + pathname + (lang === "mr" ? "?lang=mr" : "") })];
    if (description) undo.push(setTag('meta[name="description"]', "meta", { name: "description", content: description.slice(0, 300) }));
    if (noindex) undo.push(setTag('meta[name="robots"]', "meta", { name: "robots", content: "noindex" }));
    if (json) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = json;
      document.head.appendChild(script);
      undo.push(() => script.remove());
    }
    return () => {
      document.title = previousTitle;
      undo.forEach((fn) => fn());
    };
  }, [title, description, json, noindex, pathname, lang]);
}
