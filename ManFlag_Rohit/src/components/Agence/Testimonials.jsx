import React, { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useLang } from "../../i18n/LanguageContext";
import { Lines, Reveal } from "../Site/motion";

const voices = [
  { name: "Alex Morgan", en: "Joining this gym was the best decision for my health journey. The trainers push me to limits I never thought I'd reach!", mr: "या जिममध्ये येणे हा माझ्या आरोग्यासाठी घेतलेला सर्वात चांगला निर्णय होता. मी कधी विचारही केला नव्हता अशा मर्यादेपर्यंत प्रशिक्षक मला घेऊन जातात!" },
  { name: "Priya Verma", en: "Great atmosphere and expert coaching. I've transformed my body and confidence. Highly recommended!", mr: "छान वातावरण आणि उत्तम मार्गदर्शन. माझे शरीर आणि आत्मविश्वास दोन्ही बदलले. नक्की जॉइन करा!" },
  { name: "Rohan Patel", en: "The best gym I've trained at! The community here motivates you every single day.", mr: "मी ट्रेनिंग घेतलेली सर्वात चांगली जिम! इथले लोक तुम्हाला रोज प्रेरणा देतात." },
  { name: "Sara Khan", en: "I love working here! The team keeps me motivated and helps me push beyond my limits.", mr: "मला इथे काम करायला खूप आवडते! टीम मला प्रेरणा देते आणि माझ्या मर्यादा ओलांडायला मदत करते." },
];

const Testimonials = () => {
  const { L } = useLang();
  const [index, setIndex] = useState(0);
  const voice = voices[index];
  const move = (step) => setIndex((i) => (i + step + voices.length) % voices.length);
  const arrow = "w-14 h-14 rounded-full border border-white/30 flex items-center justify-center hover:bg-red-600 hover:border-red-600 transition-colors duration-300 cursor-pointer";

  return (
    <section className="bg-black text-white px-5 sm:px-8 lg:px-12 py-20 md:py-28 lg:py-36">
      <div className="max-w-[1560px] mx-auto">
        <Lines className="title text-2xl lg:text-3xl text-red-500" lines={[L("What people say", "लोक काय म्हणतात")]} />
        <div className="mt-8 lg:mt-12 min-h-[19rem] sm:min-h-[15rem] lg:min-h-[21rem]" aria-live="polite">
          <figure key={index} className="voice">
            <blockquote className="title font-bold text-[1.7rem] sm:text-4xl lg:text-6xl max-w-[22ch] sm:max-w-none lg:max-w-[24ch]">{L(voice.en, voice.mr)}</blockquote>
            <figcaption className="mt-7 text-lg text-white/75">{voice.name}</figcaption>
          </figure>
        </div>
        <Reveal className="mt-8 flex items-center gap-3">
          <button type="button" onClick={() => move(-1)} aria-label={L("Previous", "मागील")} className={arrow}><ArrowLeft size={20} /></button>
          <button type="button" onClick={() => move(1)} aria-label={L("Next", "पुढील")} className={arrow}><ArrowRight size={20} /></button>
          <span className="latin ml-3 text-base text-white/70 tabular-nums">{index + 1} / {voices.length}</span>
        </Reveal>
      </div>
    </section>
  );
};

export default Testimonials;
