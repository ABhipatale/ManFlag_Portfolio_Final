import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { useScrollProgress } from "../../hooks/useMotion";
import { useLang } from "../../i18n/LanguageContext";
import { useIntroDone, prefersCalm } from "../../lib/intro";
import { scrollToElement } from "../../lib/scroll";
import { gymWhatsapp } from "../../lib/site";
import { btn } from "../Site/buttons";
import Navone from "./Nav/Navone";

/** Letters near the pointer bulk up and the others slim down, so the word keeps its width. */
const pump = (word, x) => {
  const letters = [...word.querySelectorAll("[data-letter]")];
  const boxes = letters.map((letter) => letter.getBoundingClientRect());
  const reach = window.innerWidth * 0.13;
  const near = boxes.map((box) => Math.exp(-(((x - box.left - box.width / 2) / reach) ** 2)));
  const average = near.reduce((sum, n) => sum + n, 0) / near.length;
  letters.forEach((letter, i) => letter.style.setProperty("--pump", (near[i] - average).toFixed(3)));
};
const relax = (word) => word.querySelectorAll("[data-letter]").forEach((letter) => letter.style.removeProperty("--pump"));

const Row = ({ text, from, className }) => (
  <span className={`hero-row ${className}`}>
    {[...text].map((letter, i) => (
      <span key={letter} data-letter className="hero-letter" style={{ "--i": from + i }}><span>{letter}</span></span>
    ))}
  </span>
);

const tiles = ["plate", "dumbbells", "kettlebells", "bar"];

/** A flat red poster: the name runs from edge to edge behind the founder. --p is the scroll position (0…1). */
const HomeLanding = () => {
  const { L } = useLang();
  const ready = useIntroDone();
  const word = useRef(null);
  const section = useScrollProgress((p, calm) => word.current?.parentElement.style.setProperty("--p", calm ? 0 : p), { from: 0, to: 0 });

  useEffect(() => {
    if (prefersCalm()) return;
    const el = section.current;
    let frame = 0;
    const onMove = (e) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        pump(word.current, e.clientX);
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      relax(word.current);
    };
    const leaving = ["pointerleave", "pointerup", "pointercancel"];
    el.addEventListener("pointermove", onMove, { passive: true });
    leaving.forEach((name) => el.addEventListener(name, onLeave));
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", onMove);
      leaving.forEach((name) => el.removeEventListener(name, onLeave));
    };
  }, [section]);

  return (
    <section ref={section} className={`hero ${ready ? "is-in" : ""}`}>
      <Navone />

      <h1 ref={word} className="hero-word">
        <span className="sr-only">ManFlag Fitness</span>
        <span aria-hidden="true" className="contents">
          <Row text="MAN" from={0} className="hero-row-man" />
          <Row text="FLAG" from={3} className="hero-row-flag" />
        </span>
      </h1>

      {/* Small photos of the gym, for looks only. Hidden ones are never downloaded. */}
      <div aria-hidden="true">
        {tiles.map((name, i) => (
          <span key={name} className={`hero-tile hero-tile-${i + 1}`} style={{ "--i": i }}>
            <img src={`/media/tile-${name}.webp`} alt="" width="420" height="560" loading="lazy" fetchPriority="low" />
          </span>
        ))}
      </div>

      <img
        data-first-photo
        src="/media/founder-hero-800.webp"
        srcSet="/media/founder-hero-480.webp 480w, /media/founder-hero-800.webp 800w, /media/founder-hero-1200.webp 1200w"
        sizes="(min-width: 768px) and (min-aspect-ratio: 1/1) min(37vw, 68svh), min(86vw, 43svh)"
        width="800"
        height="1207"
        fetchPriority="high"
        alt={L("Ganesh Waske, founder and head coach of ManFlag Fitness", "गणेश वास्के, ManFlag Fitness चे संस्थापक आणि मुख्य प्रशिक्षक")}
        className="hero-photo"
      />

      <div className="hero-foot">
        <div className="hero-foot-text">
          <p className="title text-balance text-[clamp(1.5rem,2.5vw,2.5rem)]">
            {L("Stronger bodies. Confident minds.", "मजबूत शरीर. आत्मविश्वासी मन.")}
          </p>
          <p className="hero-sub mt-2 text-base leading-relaxed text-white/90">
            {L("Strength and body transformation gym in Kusur, Karad. Training people since 2018.", "कुसूर, कराड येथील स्ट्रेंथ आणि बॉडी ट्रान्सफॉर्मेशन जिम. २०१८ पासून सेवेत.")}
          </p>
        </div>
        <div className="hero-foot-side">
          <Link to="/about" className="hero-coach group">
            <span className="title block text-xl">{L("Ganesh Waske", "गणेश वास्के")}</span>
            <span className="text-base text-white/90 underline decoration-white/40 underline-offset-4 group-hover:decoration-white">{L("Founder and head coach", "संस्थापक आणि मुख्य प्रशिक्षक")}</span>
          </Link>
          <div className="hero-actions">
            <button type="button" onClick={() => scrollToElement(document.getElementById("book-call"))} className={`${btn} hero-book px-4! sm:px-7!`}>
              {L("Book a call", "कॉल बुक करा")} <ArrowUpRight size={18} className="transition-transform duration-300 group-hover:rotate-45" />
            </button>
            <a href={gymWhatsapp(L("Hi ManFlag Fitness, I want to know about joining the gym.", "नमस्कार ManFlag Fitness, मला जिम जॉइन करण्याबद्दल माहिती हवी आहे."))} target="_blank" rel="noreferrer" className={`${btn} border border-white/60 text-white hover:bg-white hover:text-black px-4! sm:px-7!`}>
              <MessageCircle size={18} /> WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HomeLanding;
