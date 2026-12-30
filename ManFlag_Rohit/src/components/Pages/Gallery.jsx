import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import Footer from "../Home/Footer";
import Navone from "../Home/Nav/Navone";
import { Lines, Photo, Reveal } from "../Site/motion";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useLang } from "../../i18n/LanguageContext";
import { PHOTOS } from "../../lib/photos";
import { holdScroll } from "../../lib/scroll";

const change = (n) => ({ name: `change-${n}`, type: "change", en: "Body transformation, before and after", mr: "बॉडी ट्रान्सफॉर्मेशन, आधी आणि नंतर" });
const gym = (n, en, mr) => ({ name: `gym-${n}`, type: "gym", en, mr });
const photos = [
  change(1), gym(3, "Marigold garland on the pull-up bar", "पुल-अप बारवरील झेंडूचा हार"), change(2),
  { name: "founder", type: "coach", en: "Ganesh Waske, founder and head coach", mr: "गणेश वास्के, संस्थापक आणि मुख्य प्रशिक्षक" },
  gym(4, "Leg press machine", "लेग प्रेस मशीन"), change(3), gym(9, "Barbell on the floor", "जमिनीवरील बारबेल"), change(4),
  gym(5, "Row machine", "रो मशीन"), change(5), { name: "founder-flex", type: "coach", en: "Ganesh Waske", mr: "गणेश वास्के" },
  gym(6, "Dumbbell rack under the Indian flag", "भारतीय ध्वजाखालील डंबेल रॅक"), change(6), gym(8, "Kettlebells", "केटलबेल"), change(7),
  gym(16, "Dumbbells", "डंबेल"), change(8), gym(1, "Loaded bar on the rack", "रॅकवरील बार"),
  { name: "founder-focus", type: "coach", en: "Ganesh Waske", mr: "गणेश वास्के" }, gym(13, "Plate-loaded leg press", "प्लेट लोडेड लेग प्रेस"),
];
const filters = [["all", "All", "सर्व"], ["change", "Transformations", "ट्रान्सफॉर्मेशन"], ["gym", "The gym", "जिम"], ["coach", "Coach", "प्रशिक्षक"]];

function Viewer({ list, start, onClose }) {
  const { L } = useLang();
  const [index, setIndex] = useState(start);
  const dialog = useRef(null);
  const touch = useRef(0);
  const photo = list[index];
  const move = useCallback((step) => setIndex((i) => (i + step + list.length) % list.length), [list.length]);

  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    holdScroll(true);
    return () => {
      holdScroll(false);
      el.close();
    };
  }, []);

  const round = "w-12 h-12 rounded-full bg-black border border-white/30 flex items-center justify-center hover:bg-red-600 transition-colors cursor-pointer";
  return (
    <dialog
      ref={dialog}
      aria-label={L("Photo viewer", "फोटो")}
      className="viewer"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={(e) => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 50) move(d < 0 ? 1 : -1); }}
    >
      <div className="h-full flex flex-col p-4 sm:p-6 gap-4">
        <div className="flex items-center justify-between">
          <span className="latin tabular-nums text-white/80">{index + 1} / {list.length}</span>
          <button type="button" autoFocus onClick={onClose} aria-label={L("Close", "बंद करा")} className={round}><X size={20} /></button>
        </div>
        <div className="flex-1 min-h-0 flex items-center justify-center" onClick={(e) => e.target === e.currentTarget && onClose()}>
          <Photo key={photo.name} name={photo.name} eager sizes="90vw" alt={L(photo.en, photo.mr)} className="w-auto! h-auto! max-w-full max-h-full object-contain!" />
        </div>
        <div className="flex items-center justify-between gap-4">
          <button type="button" onClick={() => move(-1)} aria-label={L("Previous", "मागील")} className={round}><ArrowLeft size={20} /></button>
          <p aria-live="polite" className="text-center text-base text-white/90">{L(photo.en, photo.mr)}</p>
          <button type="button" onClick={() => move(1)} aria-label={L("Next", "पुढील")} className={round}><ArrowRight size={20} /></button>
        </div>
      </div>
    </dialog>
  );
}

export default function Gallery() {
  const { L } = useLang();
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(null);
  const list = photos.filter((p) => filter === "all" || p.type === filter);
  usePageMeta({
    title: L("Gallery and Transformations | ManFlag Fitness", "गॅलरी आणि ट्रान्सफॉर्मेशन | ManFlag Fitness"),
    description: L("Real transformations and photos from inside ManFlag Fitness, Kusur, Karad.", "ManFlag Fitness, कुसूर, कराड येथील खरे ट्रान्सफॉर्मेशन आणि जिमचे फोटो."),
  });

  return (
    <main className="bg-white text-black">
      <Navone />
      <section className="px-3 sm:px-8 lg:px-12 pt-28 md:pt-40 pb-20 lg:pb-32 min-h-screen">
        <div className="max-w-[1560px] mx-auto">
          <div className="px-2 sm:px-0">
            <Lines as="h1" className="display text-[clamp(2.2rem,8.4vw,9rem)]" lines={[L("Hard work", "मेहनत"), <span key="s" className="text-red-600">{L("shows.", "दिसते.")}</span>]} />
            <div role="group" aria-label={L("Filter photos", "फोटो निवडा")} className="mt-8 lg:mt-12 flex flex-wrap gap-2">
              {filters.map(([key, en, mr]) => (
                <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`min-h-12 px-5 rounded-full border-2 text-base font-semibold transition-colors duration-300 cursor-pointer ${filter === key ? "bg-red-600 border-red-600 text-white" : "border-black/20 hover:border-black"}`}>
                  {L(en, mr)}
                </button>
              ))}
            </div>
          </div>

          <ul key={filter} className="mt-8 lg:mt-12 columns-2 md:columns-3 xl:columns-4 gap-2.5 sm:gap-5">
            {list.map((p, i) => (
              <Reveal as="li" key={p.name} delay={(i % 4) * 70} className="mb-2.5 sm:mb-5 break-inside-avoid">
                <button type="button" onClick={() => setOpen(i)} aria-label={`${L("Open photo", "फोटो उघडा")}: ${L(p.en, p.mr)}`} className="block w-full overflow-hidden bg-[#111] cursor-zoom-in" style={{ aspectRatio: `${PHOTOS[p.name][0]} / ${PHOTOS[p.name][1]}` }}>
                  <Photo name={p.name} sizes="(min-width: 1280px) 24vw, (min-width: 768px) 32vw, 48vw" alt="" className="transition-[scale] duration-1000 ease-lift hover:scale-105" />
                </button>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>
      {open !== null && <Viewer list={list} start={open} onClose={() => setOpen(null)} />}
      <Footer />
    </main>
  );
}
