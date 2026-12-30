import React, { useRef } from "react";
import { useLang } from "../../i18n/LanguageContext";
import { Counter, LitText, Photo, Reveal, Shutter } from "../Site/motion";
import DotFlag from "./DotFlag";

const About = () => {
  const { L } = useLang();
  const belowRef = useRef(null);
  const facts = [
    [<Counter key="m" to={500} suffix="+" />, L("members train with us", "सदस्य आमच्यासोबत ट्रेनिंग घेतात")],
    [<Counter key="t" to={350} suffix="+" />, L("body transformations", "बॉडी ट्रान्सफॉर्मेशन")],
    ["2018", L("open since", "पासून सुरू")],
  ];

  return (
    <section className="bg-black text-white px-5 sm:px-8 lg:px-12 py-20 md:py-32 lg:py-40 overflow-hidden">
      <div className="max-w-[1560px] mx-auto grid lg:grid-cols-12 gap-x-10 gap-y-14">
        <div className="lg:col-span-8 relative">
          <LitText
            className="title font-bold text-[1.7rem] sm:text-4xl lg:text-[3.4rem] leading-[1.16]!"
            text={L(
              "What started as one man's passion for fitness in a small town is now a community of people chasing strength and discipline every day.",
              "एका छोट्या गावात एका माणसाच्या फिटनेसच्या आवडीतून सुरू झालेला हा प्रवास आज रोज ताकद आणि शिस्तीसाठी झटणाऱ्या लोकांचा परिवार बनला आहे."
            )}
          />
          <DotFlag belowRef={belowRef} />
        </div>

        <Shutter className="lg:col-span-4 lg:row-span-2 aspect-[4/5] lg:aspect-auto lg:min-h-[560px] -mr-5 sm:-mr-8 lg:-mr-12">
          <Photo name="gym-11" sizes="(min-width: 1024px) 36vw, 100vw" alt={L("Dumbbell rack under the Indian flag at ManFlag Fitness", "ManFlag Fitness मध्ये भारतीय ध्वजाखालील डंबेल रॅक")} className="object-[50%_35%]" />
        </Shutter>

        <div ref={belowRef} className="lg:col-span-8 self-end">
          <Reveal as="p" className="max-w-xl text-lg text-white/75 leading-relaxed">
            {L(
              "This gym is built on hard work, dedication and the belief that every person can transform their body and mind. Beginners are as welcome as athletes.",
              "ही जिम मेहनत, समर्पण आणि प्रत्येक व्यक्ती आपले शरीर आणि मन बदलू शकते या विश्वासावर उभी आहे. नवीन सुरुवात करणाऱ्यांचे आणि खेळाडूंचेही इथे तितकेच स्वागत आहे."
            )}
          </Reveal>
          <dl className="mt-12 lg:mt-16 grid sm:grid-cols-3 gap-x-6 border-t border-white/20">
            {facts.map(([value, label], i) => (
              <Reveal key={i} delay={i * 90} className="flex sm:flex-col-reverse items-baseline sm:items-start justify-between gap-1 py-5 border-b sm:border-b-0 border-white/20">
                <dt className="text-base text-white/75">{label}</dt>
                <dd className="display latin text-5xl lg:text-[clamp(3rem,4.6vw,4.5rem)]">{value}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
};

export default About;
