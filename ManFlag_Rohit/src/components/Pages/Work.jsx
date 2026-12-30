import React from "react";
import { MessageCircle } from "lucide-react";
import Footer from "../Home/Footer";
import Navone from "../Home/Nav/Navone";
import { btnLine } from "../Site/buttons";
import { Lines, Photo, Reveal, Shutter } from "../Site/motion";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useLang } from "../../i18n/LanguageContext";
import { gymWhatsapp } from "../../lib/site";

const services = [
  { photo: "change-1", en: "Body transformation", mr: "बॉडी ट्रान्सफॉर्मेशन", textEn: "A complete change: training, food and daily habits planned together, with a coach who keeps you on track.", textMr: "संपूर्ण बदल: ट्रेनिंग, आहार आणि रोजच्या सवयी यांचे एकत्र नियोजन, आणि सोबत लक्ष ठेवणारा प्रशिक्षक." },
  { photo: "change-2", en: "Strength training", mr: "स्ट्रेंथ ट्रेनिंग", textEn: "Heavy basics done with correct form, getting stronger step by step.", textMr: "योग्य पद्धतीने केलेले मूलभूत हेवी व्यायाम आणि टप्प्याटप्प्याने वाढणारी ताकद." },
  { photo: "change-3", en: "Fat loss", mr: "फॅट लॉस", textEn: "Lose fat and keep your energy, with workouts and food you can follow every week.", textMr: "दर आठवड्याला पाळता येईल अशा व्यायाम आणि आहारासह चरबी कमी करा, ऊर्जा टिकवा." },
  { photo: "change-4", en: "Muscle building", mr: "मसल बिल्डिंग", textEn: "A structured split and enough food to add lean muscle.", textMr: "स्नायू वाढवण्यासाठी नियोजित वर्कआउट आणि पुरेसा आहार." },
  { photo: "change-5", en: "Athletic conditioning", mr: "खेळाडूंसाठी कंडिशनिंग", textEn: "Stamina, speed and agility for people who play a sport.", textMr: "खेळ खेळणाऱ्यांसाठी स्टॅमिना, वेग आणि चपळता." },
  { photo: "change-6", en: "Weight loss journey", mr: "वजन कमी करण्याचा प्रवास", textEn: "For anyone who has tried before and stopped. Start slowly, stay regular.", textMr: "आधी प्रयत्न करून थांबलेल्यांसाठी. हळू सुरुवात करा, नियमित राहा." },
  { photo: "change-7", en: "Lean muscle program", mr: "लीन मसल प्रोग्राम", textEn: "Build muscle and stay athletic, without the extra weight.", textMr: "जास्तीचे वजन न वाढवता स्नायू वाढवा आणि चपळ राहा." },
  { photo: "change-8", en: "Full body recomposition", mr: "फुल बॉडी रिकंपोझिशन", textEn: "Bring body fat down and muscle up at the same time.", textMr: "एकाच वेळी चरबी कमी करा आणि स्नायू वाढवा." },
];

const Work = () => {
  const { L } = useLang();
  usePageMeta({
    title: L("Training Services in Karad | ManFlag Fitness", "ट्रेनिंग सेवा, कराड | ManFlag Fitness"),
    description: L("Body transformation, strength training, fat loss and muscle building programs at ManFlag Fitness, Kusur, Karad.", "ManFlag Fitness, कुसूर, कराड येथे बॉडी ट्रान्सफॉर्मेशन, स्ट्रेंथ ट्रेनिंग, फॅट लॉस आणि मसल बिल्डिंग प्रोग्राम."),
  });

  return (
    <main className="bg-black text-white min-h-screen">
      <Navone />
      <header className="px-5 sm:px-8 lg:px-12 pt-28 md:pt-40 pb-12 lg:pb-20">
        <div className="max-w-[1560px] mx-auto">
          <Lines as="h1" className="display text-[clamp(1.7rem,8.8vw,9.4rem)]" lines={[L("Transforming", "शरीर बदला."), L("bodies. Rebuilding", "आत्मविश्वास"), <span key="c" className="text-red-600">{L("confidence.", "परत मिळवा.")}</span>]} />
          <Reveal as="p" className="mt-8 max-w-xl text-lg lg:text-xl text-white/80 leading-relaxed">
            {L("Eight ways to train with us. The photos are transformations from our gallery.", "आमच्यासोबत ट्रेनिंग घेण्याचे आठ मार्ग. फोटो आमच्या गॅलरीतील ट्रान्सफॉर्मेशनचे आहेत.")}
          </Reveal>
        </div>
      </header>

      <section className="px-5 sm:px-8 lg:px-12 pb-20 lg:pb-32">
        <ol className="max-w-[1560px] mx-auto">
          {services.map((s, i) => (
            <li key={s.photo} className="grid md:grid-cols-12 gap-6 lg:gap-12 items-center py-10 lg:py-16 border-t border-white/20">
              <Shutter className={`aspect-[4/5] sm:aspect-[4/3] md:aspect-[4/5] lg:max-h-[78vh] md:col-span-5 lg:col-span-4 ${i % 2 ? "md:order-2 md:col-start-8 lg:col-start-9" : ""}`}>
                <Photo name={s.photo} sizes="(min-width: 768px) 36vw, 100vw" alt={L("Before and after photos of a transformation", "ट्रान्सफॉर्मेशनचे आधी आणि नंतरचे फोटो")} />
              </Shutter>
              <div className={i % 2 ? "md:col-span-7 lg:col-span-8 md:row-start-1 md:col-start-1" : "md:col-span-7 lg:col-span-8"}>
                <Lines className="display text-[clamp(1.7rem,4.4vw,5.2rem)]" lines={[L(s.en, s.mr)]} />
                <Reveal>
                  <p className="mt-5 max-w-lg text-lg lg:text-xl text-white/80 leading-relaxed">{L(s.textEn, s.textMr)}</p>
                  <a href={gymWhatsapp(L(`Hi ManFlag Fitness, I want to know about ${s.en}.`, `नमस्कार ManFlag Fitness, मला ${s.mr} याबद्दल माहिती हवी आहे.`))} target="_blank" rel="noreferrer" className={`${btnLine} mt-7`}>
                    <MessageCircle size={18} /> {L("Ask about this", "याबद्दल विचारा")}
                  </a>
                </Reveal>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <Footer />
    </main>
  );
};

export default Work;
