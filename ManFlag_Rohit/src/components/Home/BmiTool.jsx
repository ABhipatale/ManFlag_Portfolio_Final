import React, { useId, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useLang } from "../../i18n/LanguageContext";
import { btnRed } from "../Site/buttons";
import { Lines, Reveal } from "../Site/motion";

// Ranges commonly used for Indian adults
const RANGES = [
  { upTo: 18.5, en: "Underweight", mr: "वजन कमी", goal: "muscle" },
  { upTo: 23, en: "Healthy range", mr: "योग्य वजन", goal: "strength" },
  { upTo: 25, en: "Overweight", mr: "वजन जास्त", goal: "weight" },
  { upTo: Infinity, en: "Obese range", mr: "वजन खूप जास्त", goal: "weight" },
];
const [LOW, HIGH] = [14, 34];
const place = (bmi) => `${((Math.min(HIGH, Math.max(LOW, bmi)) - LOW) / (HIGH - LOW)) * 100}%`;

function Slider({ label, unit, value, onChange, min, max }) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-lg text-white/80">{label}</label>
        <output htmlFor={id} className="display latin text-4xl lg:text-5xl">{value}<span className="text-lg text-white/70 ml-1.5">{unit}</span></output>
      </div>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="barbell mt-3 w-full" style={{ "--fill": `${((value - min) / (max - min)) * 100}%` }} />
    </div>
  );
}

export default function BmiTool({ onPlan }) {
  const { L } = useLang();
  const [height, setHeight] = useState(168);
  const [weight, setWeight] = useState(62);
  const bmi = weight / (height / 100) ** 2;
  const range = RANGES.find((r) => Number(bmi.toFixed(1)) < r.upTo);

  return (
    <section className="bg-black text-white px-5 sm:px-8 lg:px-12 py-20 md:py-28 lg:py-36 border-t border-white/15">
      <div className="max-w-[1560px] mx-auto grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        <div className="lg:col-span-6">
          <Lines className="display text-[clamp(2.6rem,6.6vw,6.5rem)]" lines={[L("Where do", "तुम्ही सध्या"), <span key="y" className="text-red-600">{L("you stand?", "कुठे आहात?")}</span>]} />
          <Reveal className="mt-10 max-w-xl space-y-9">
            <Slider label={L("Height", "उंची")} unit="cm" min={130} max={210} value={height} onChange={setHeight} />
            <Slider label={L("Weight", "वजन")} unit="kg" min={35} max={160} value={weight} onChange={setWeight} />
          </Reveal>
        </div>

        <Reveal delay={100} className="lg:col-span-6 bg-[#0d0d0d] border border-white/15 p-6 sm:p-10">
          <p className="text-lg text-white/80">{L("Your BMI", "तुमचा BMI")}</p>
          <div aria-live="polite" className="flex flex-wrap items-baseline gap-x-5">
            <span className="display latin tabular-nums text-[clamp(5rem,12vw,10rem)]">{bmi.toFixed(1)}</span>
            <span className="title text-2xl lg:text-3xl text-red-500">{L(range.en, range.mr)}</span>
          </div>
          <div aria-hidden="true" className="relative mt-6 pt-4">
            <span className="absolute top-0 w-1.5 h-8 -ml-[3px] bg-white transition-[left] duration-300 ease-lift" style={{ left: place(bmi) }} />
            <div className="flex h-4 gap-0.5">
              {[["bg-white/25", 4.5], ["bg-white/70", 4.5], ["bg-red-400", 2], ["bg-red-700", 9]].map(([color, size]) => <span key={color} className={color} style={{ flex: size }} />)}
            </div>
            <div className="latin relative h-6 mt-2 text-sm text-white/70 tabular-nums">
              {[18.5, 23, 25].map((n) => <span key={n} className="absolute -translate-x-1/2" style={{ left: place(n) }}>{n}</span>)}
            </div>
          </div>
          <p className="mt-6 text-base text-white/70 leading-relaxed">
            {L(
              "Ranges used for Indian adults. BMI cannot tell muscle from fat, so take it as a rough guide and not as medical advice.",
              "भारतीय प्रौढांसाठी वापरले जाणारे निकष. BMI मध्ये स्नायू आणि चरबी यांतील फरक कळत नाही, त्यामुळे हा फक्त एक अंदाज आहे, वैद्यकीय सल्ला नाही."
            )}
          </p>
          <button type="button" onClick={() => onPlan(range.goal)} className={`${btnRed} mt-7 w-full sm:w-auto`}>
            {L("Plan this with a coach", "प्रशिक्षकासोबत प्लॅन करा")} <ArrowUpRight size={18} className="transition-transform duration-300 group-hover:rotate-45" />
          </button>
        </Reveal>
      </div>
    </section>
  );
}
