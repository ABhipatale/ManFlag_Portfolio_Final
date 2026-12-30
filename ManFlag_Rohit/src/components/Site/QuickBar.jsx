import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { MapPin, MessageCircle, Phone } from "lucide-react";
import { useLang } from "../../i18n/LanguageContext";
import { GYM, gymWhatsapp } from "../../lib/site";

const HIDDEN = /^\/(admin|shop|cart|checkout|order-confirmation|track-order)/;

/** Call, WhatsApp and Directions, always one tap away. */
export default function QuickBar() {
  const { pathname } = useLocation();
  const { L } = useLang();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (HIDDEN.test(pathname)) return null;
  const chat = gymWhatsapp(L("Hi ManFlag Fitness, I want to know about joining the gym.", "नमस्कार ManFlag Fitness, मला जिम जॉइन करण्याबद्दल माहिती हवी आहे."));
  const item = "flex flex-col items-center justify-center gap-1 min-h-14 text-xs font-semibold text-white active:bg-white/10";

  return (
    <>
      <nav
        aria-label={L("Quick contact", "झटपट संपर्क")}
        inert={!shown}
        className={`md:hidden fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 bg-[#0b0b0b] border-t border-white/15 pb-[env(safe-area-inset-bottom)] transition-transform duration-500 ease-lift ${shown ? "" : "translate-y-full"}`}
      >
        <a href={`tel:${GYM.phone}`} className={item}><Phone size={19} />{L("Call", "कॉल करा")}</a>
        <a href={chat} target="_blank" rel="noreferrer" className={`${item} bg-red-600`}><MessageCircle size={19} />WhatsApp</a>
        <a href={GYM.maps} target="_blank" rel="noreferrer" className={item}><MapPin size={19} />{L("Directions", "पत्ता")}</a>
      </nav>
      <a
        href={chat}
        target="_blank"
        rel="noreferrer"
        inert={!shown}
        aria-label="WhatsApp"
        className={`hidden md:flex fixed right-5 bottom-5 z-40 items-center justify-center w-14 h-14 rounded-full bg-red-600 hover:bg-white hover:text-black text-white text-sm font-bold shadow-[0_10px_30px_rgba(0,0,0,0.45)] transition-[transform,background-color,color] duration-500 ease-lift ${shown ? "" : "translate-y-24"}`}
      >
        <MessageCircle size={24} />
      </a>
    </>
  );
}
