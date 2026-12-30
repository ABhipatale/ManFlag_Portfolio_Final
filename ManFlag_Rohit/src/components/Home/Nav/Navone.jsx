import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowUpRight, X } from "lucide-react";
import { useLang } from "../../../i18n/LanguageContext";
import { holdScroll, scrollToElement } from "../../../lib/scroll";
import { menuItems } from "../../../lib/menu";
import LanguageToggle from "../../Site/LanguageToggle";

const Navone = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { L } = useLang();
  const [open, setOpen] = useState(false);
  const [away, setAway] = useState(false);
  const menuRef = useRef(null);
  const toggleRef = useRef(null);

  // The bar steps aside while reading down and comes back on the first scroll up
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setAway(y > last && y > 240);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    holdScroll(true);
    const toggle = toggleRef.current;
    menuRef.current.querySelector("a").focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key !== "Tab") return;
      const stops = [toggle, ...menuRef.current.querySelectorAll("a, button")];
      const edge = e.shiftKey ? stops[0] : stops.at(-1);
      if (document.activeElement !== edge) return;
      e.preventDefault();
      (e.shiftKey ? stops.at(-1) : stops[0]).focus();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      holdScroll(false);
      document.removeEventListener("keydown", onKey);
      toggle?.focus({ preventScroll: true });
    };
  }, [open]);

  const bookCall = () => {
    setOpen(false);
    const form = document.getElementById("book-call");
    // Wait for the menu to give the scroll back
    if (form) setTimeout(() => scrollToElement(form), 60);
    else navigate("/BookCall");
  };

  const isActive = (path) => pathname.toLowerCase() === path.toLowerCase();

  return (
    <>
      <header className={`fixed top-0 inset-x-0 z-[60] px-4 sm:px-8 lg:px-12 pt-3 md:pt-5 transition-transform duration-500 ease-lift ${away && !open ? "-translate-y-full" : ""}`}>
        <div className="max-w-[1560px] mx-auto flex items-center justify-between gap-3">
          <Link to="/" onClick={() => setOpen(false)} aria-label="ManFlag Fitness" className="flex items-center gap-2.5 h-12 bg-[#0a0a0a] border border-white/15 rounded-full pl-1 pr-1 min-[400px]:pr-4 text-white">
            <img src="/media/logo.webp" alt="" width="40" height="40" className="w-10 h-10 rounded-full object-cover" />
            <span className="display latin text-[0.95rem] hidden min-[400px]:inline"><span className="text-red-600">Man</span>Flag</span>
          </Link>

          <nav aria-label={L("Main menu", "मुख्य मेनू")} className="hidden lg:flex items-center gap-1 h-12 bg-[#0a0a0a] border border-white/15 rounded-full p-1">
            {menuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive(item.path) ? "page" : undefined}
                className={`h-full px-5 rounded-full text-sm font-semibold inline-flex items-center transition-colors duration-300 ${isActive(item.path) ? "bg-red-600 text-white" : "text-white/75 hover:text-white hover:bg-white/10"}`}
              >
                {L(item.en, item.mr)}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <LanguageToggle className="h-12!" />
            <button type="button" onClick={bookCall} className="group hidden lg:inline-flex items-center gap-2 h-12 pl-6 pr-5 rounded-full border border-black/20 bg-white text-black hover:bg-red-600 hover:text-white text-sm font-bold transition-colors duration-300 cursor-pointer">
              {L("Book a call", "कॉल बुक करा")}
              <ArrowUpRight size={17} className="transition-transform duration-300 group-hover:rotate-45" />
            </button>
            <button
              ref={toggleRef}
              type="button"
              aria-expanded={open}
              aria-controls="site-menu"
              aria-label={open ? L("Close menu", "मेनू बंद करा") : L("Open menu", "मेनू उघडा")}
              onClick={() => setOpen(!open)}
              className="lg:hidden w-12 h-12 rounded-full bg-[#0a0a0a] border border-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              {open ? <X size={20} className="text-red-500" /> : (
                <span aria-hidden="true" className="flex flex-col gap-1.5">
                  <span className="block w-5 h-0.5 bg-white" />
                  <span className="block w-3.5 h-0.5 bg-red-600 ml-auto" />
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <div
        id="site-menu"
        ref={menuRef}
        inert={!open}
        data-lenis-prevent
        className={`lg:hidden fixed inset-0 z-50 bg-[#090909] text-white overflow-y-auto transition-[clip-path] duration-700 ease-lift ${open ? "[clip-path:inset(0)]" : "[clip-path:inset(0_0_100%_0)]"}`}
      >
        <div className={`min-h-full flex flex-col justify-between gap-8 px-5 sm:px-8 pt-24 pb-8 ${open ? "is-in" : ""}`}>
          <nav aria-label={L("Main menu", "मुख्य मेनू")}>
            {menuItems.map((item, i) => (
              <Link key={item.path} to={item.path} onClick={() => setOpen(false)} aria-current={isActive(item.path) ? "page" : undefined} className={`display block py-2 text-[clamp(2.4rem,12.5vw,5rem)] ${isActive(item.path) ? "text-red-600" : "text-white"}`}>
                <span className="line" style={{ "--i": i }}><span>{L(item.en, item.mr)}</span></span>
              </Link>
            ))}
          </nav>
          <button type="button" onClick={bookCall} className="w-full min-h-14 px-6 rounded-full bg-red-600 text-white font-bold flex items-center justify-between cursor-pointer">
            {L("Book a fitness call", "फिटनेस कॉल बुक करा")} <ArrowUpRight size={20} />
          </button>
        </div>
      </div>
    </>
  );
};

export default Navone;
