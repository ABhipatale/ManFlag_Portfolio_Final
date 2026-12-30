import React, { useState } from "react";
import { useLang } from "../../i18n/LanguageContext";
import { Lines, Photo, Reveal } from "../Site/motion";

const programs = [
  { photo: "gym-1", en: "Weightlifting", mr: "वेटलिफ्टिंग", textEn: "Barbell and muscle-building programs made for you, to grow strength and lean muscle.", textMr: "ताकद आणि स्नायू वाढवण्यासाठी तुमच्यासाठी खास तयार केलेले बारबेल आणि मसल बिल्डिंग प्रोग्राम." },
  { photo: "gym-18", en: "Fat loss", mr: "फॅट लॉस", textEn: "High-effort conditioning together with food habits you can actually keep.", textMr: "भरपूर घाम गाळणारे कंडिशनिंग आणि रोज पाळता येतील अशा खाण्याच्या सवयी." },
  { photo: "founder-focus", en: "Competition prep", mr: "स्पर्धेची तयारी", textEn: "Preparation for the stage: peak condition, symmetry and readiness.", textMr: "स्टेजसाठी तयारी: सर्वोत्तम कंडिशन, शरीराचा समतोल आणि आत्मविश्वास." },
  { photo: "gym-8", en: "Functional training", mr: "फंक्शनल ट्रेनिंग", textEn: "Mobility, core strength and stamina for everyday life and sport.", textMr: "रोजच्या जीवनासाठी आणि खेळासाठी लवचिकता, कोअर ताकद आणि स्टॅमिना." },
];

const TeamMain = () => {
  const { L } = useLang();
  const [active, setActive] = useState(0);

  return (
    <section className="bg-white text-black px-5 sm:px-8 lg:px-12 py-20 md:py-28 lg:py-36">
      <div className="max-w-[1560px] mx-auto">
        <Lines
          className="display text-[clamp(2.2rem,10.5vw,10rem)]"
          lines={[L("Built to", "बदल घडवण्यासाठी"), <span key="t" className="text-red-600">{L("transform", "बनलेले")}</span>]}
        />

        <div className="mt-12 lg:mt-20 grid lg:grid-cols-12 gap-8 lg:gap-14 items-start">
          <ul className="lg:col-span-7 border-t-2 border-black">
            {programs.map((item, i) => {
              const on = i === active;
              return (
                <li key={item.en} className="border-b border-black/20">
                  <button
                    type="button"
                    aria-expanded={on}
                    aria-controls={`program-${i}`}
                    onClick={() => setActive(i)}
                    onMouseEnter={() => window.matchMedia("(hover: hover)").matches && setActive(i)}
                    className="w-full flex items-center justify-between gap-4 py-5 lg:py-7 text-left cursor-pointer"
                  >
                    <span className={`display text-[clamp(1.6rem,4.2vw,3.5rem)] transition-[color,translate] duration-500 ease-lift ${on ? "text-red-600 lg:translate-x-3" : ""}`}>{L(item.en, item.mr)}</span>
                    <span aria-hidden="true" className={`shrink-0 relative w-6 h-6 transition-transform duration-500 ease-lift ${on ? "rotate-180" : ""}`}>
                      <span className="absolute inset-y-[11px] inset-x-0 bg-current" />
                      <span className={`absolute inset-x-[11px] inset-y-0 bg-current transition-transform duration-500 ${on ? "scale-y-0" : ""}`} />
                    </span>
                  </button>
                  <div id={`program-${i}`} inert={!on} className={`grid transition-[grid-template-rows] duration-500 ease-lift ${on ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                    <div className="overflow-hidden">
                      <p className="max-w-lg pb-6 text-lg text-black/75 leading-relaxed lg:pl-3">{L(item.textEn, item.textMr)}</p>
                      <div className="lg:hidden aspect-[4/3] mb-6 overflow-hidden">
                        <Photo name={item.photo} sizes="100vw" alt="" className="object-[50%_40%]" />
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <Reveal className="hidden lg:block lg:col-span-5 sticky top-28 aspect-[4/5] overflow-hidden bg-black">
            {programs.map((item, i) => (
              <div key={item.photo} className={`absolute inset-0 transition-[clip-path] duration-700 ease-lift ${i <= active ? "[clip-path:inset(0)]" : "[clip-path:inset(100%_0_0_0)]"}`}>
                <Photo name={item.photo} sizes="36vw" alt="" className={`transition-[scale] duration-[1.2s] ease-lift ${i === active ? "scale-100" : "scale-115"}`} />
              </div>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
};

export default TeamMain;
