import React, { useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useScrollProgress } from "../../hooks/useMotion";
import { useLang } from "../../i18n/LanguageContext";
import { btnLine } from "../Site/buttons";
import { Lines, Photo } from "../Site/motion";

const photos = [
  ["gym-9", "Barbell on the floor", "जमिनीवरील बारबेल"],
  ["gym-4", "Leg press machine", "लेग प्रेस मशीन"],
  ["gym-16", "Dumbbell rack", "डंबेल रॅक"],
  ["gym-3", "Marigold garland on the pull-up bar", "पुल-अप बारवरील झेंडूचा हार"],
  ["gym-13", "Plate-loaded leg press", "प्लेट लोडेड लेग प्रेस"],
  ["gym-8", "Kettlebells", "केटलबेल"],
  ["gym-5", "Row machine", "रो मशीन"],
];

/** On large screens the row slides sideways while the page scrolls. On phones it is swiped by hand. */
export default function GymStrip() {
  const { L } = useLang();
  const row = useRef(null);
  const ref = useScrollProgress((p, calm) => {
    const el = row.current;
    if (!el) return;
    const wide = !calm && window.matchMedia("(min-width: 1024px)").matches;
    el.style.transform = wide ? `translate3d(${-p * Math.max(0, el.scrollWidth - window.innerWidth)}px, 0, 0)` : "";
  }, { from: 0, to: 1 });

  return (
    <section ref={ref} className="bg-black text-white lg:h-[230vh] motion-reduce:lg:h-auto">
      <div className="lg:sticky lg:top-0 lg:h-screen lg:min-h-[640px] flex flex-col justify-center gap-10 py-20 lg:py-0 overflow-hidden motion-reduce:lg:static motion-reduce:lg:h-auto motion-reduce:lg:py-24">
        <div className="px-5 sm:px-8 lg:px-12 flex flex-wrap items-end justify-between gap-6">
          <Lines className="display text-[clamp(2.5rem,6.6vw,6.5rem)]" lines={[L("Real iron.", "खरे लोखंड."), <span key="r" className="text-red-600">{L("Real floor.", "खरा सराव.")}</span>]} />
          <Link to="/Gallery" className={btnLine}>{L("See the gallery", "गॅलरी पाहा")} <ArrowUpRight size={18} className="transition-transform duration-300 group-hover:rotate-45" /></Link>
        </div>
        <ul ref={row} tabIndex={0} aria-label={L("Photos of the gym", "जिमचे फोटो")} className="no-bar flex gap-3 lg:gap-5 px-5 sm:px-8 lg:px-12 overflow-x-auto lg:overflow-visible lg:w-max max-lg:snap-x max-lg:snap-mandatory motion-reduce:w-auto! motion-reduce:overflow-x-auto!">
          {photos.map(([name, en, mr], i) => (
            <li key={name} className={`shrink-0 snap-center overflow-hidden bg-[#111] w-[68vw] sm:w-[42vw] aspect-[3/4] lg:aspect-auto lg:h-[56vh] ${i % 3 === 1 ? "lg:w-[52vh]" : "lg:w-[38vh]"}`}>
              <Photo name={name} sizes="(min-width: 1024px) 30vw, 68vw" alt={L(en, mr)} className="transition-[scale] duration-1000 ease-lift hover:scale-105" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
