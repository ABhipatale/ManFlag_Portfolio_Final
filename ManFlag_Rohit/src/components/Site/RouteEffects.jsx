import React, { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { useLang } from "../../i18n/LanguageContext";
import { jumpToTop } from "../../lib/scroll";

const isTool = (path) => /^\/(admin|shop|cart|checkout|order-confirmation|track-order)/.test(path);

/** What happens on every page change: start at the top, set the page language, lift the red sheet. */
export default function RouteEffects() {
  const { pathname } = useLocation();
  const navigation = useNavigationType();
  const { lang } = useLang();
  const first = useRef(pathname);
  const sheet = useRef(null);

  useEffect(() => {
    document.documentElement.lang = pathname.startsWith("/admin") ? "en" : lang; // the admin panel is in English
  }, [lang, pathname]);

  useEffect(() => {
    if (first.current === pathname) return;
    first.current = null;
    if (navigation !== "POP") jumpToTop();
    // Shopping and admin pages change at once, without the sheet
    if (isTool(pathname) || !sheet.current) return;
    sheet.current.classList.remove("curtain");
    void sheet.current.offsetWidth; // lets the same animation start again
    sheet.current.classList.add("curtain");
  }, [pathname, navigation]);

  return <div ref={sheet} aria-hidden="true" className="fixed inset-0 z-[95] bg-red-600 -translate-y-[101%] pointer-events-none" />;
}
