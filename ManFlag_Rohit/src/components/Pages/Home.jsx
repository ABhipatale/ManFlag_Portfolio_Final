import React, { lazy, Suspense, useState } from "react";
import { flushSync } from "react-dom";
import HomeLanding from "../Home/HomeLanding";
import About from "../Agence/About";
import TeamMain from "../Team/TeamMain";
import GymStrip from "../Home/GymStrip";
import Story from "../Projects/Story";
import BmiTool from "../Home/BmiTool";
import BookCall from "../Contact/BookCall";
import Testimonials from "../Agence/Testimonials";
import Footer from "../Home/Footer";
import { Marquee } from "../Site/motion";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useLang } from "../../i18n/LanguageContext";
import { scrollToElement } from "../../lib/scroll";
import { SHOP_READY } from "../../lib/site";

const FeaturedProducts = lazy(() => import("../Shop/FeaturedProducts"));

const Home = () => {
  const { L } = useLang();
  const [goal, setGoal] = useState("");
  usePageMeta({
    title: L("ManFlag Fitness | Gym in Kusur, Karad", "ManFlag Fitness | कुसूर, कराड येथील जिम"),
    description: L(
      "ManFlag Fitness is a strength and body transformation gym in Kusur, near Karad, Maharashtra. Training since 2018 with founder and head coach Ganesh Waske.",
      "ManFlag Fitness ही कराडजवळील कुसूर येथील स्ट्रेंथ आणि बॉडी ट्रान्सफॉर्मेशन जिम आहे. २०१८ पासून, संस्थापक आणि मुख्य प्रशिक्षक गणेश वास्के यांच्या मार्गदर्शनाखाली."
    ),
  });

  const planWithCoach = (nextGoal) => {
    flushSync(() => setGoal(nextGoal)); // the form is rebuilt with the goal, so scroll to the new one
    scrollToElement(document.getElementById("book-call"));
  };

  return (
    <main className="w-full bg-black text-white">
      <HomeLanding />
      <Marquee
        className="bg-white text-black py-3 md:py-4 display text-xl md:text-3xl"
        speed={36}
        separator={<span aria-hidden="true" className="mx-5 md:mx-8 h-[0.7em] w-1.5 bg-red-600 skew-x-[-16deg]" />}
        items={[L("Strength", "ताकद"), L("Discipline", "शिस्त"), L("Consistency", "सातत्य"), L("Transformation", "बदल")]}
      />
      <About />
      <TeamMain />
      {SHOP_READY && <Suspense fallback={null}><FeaturedProducts /></Suspense>}
      <GymStrip />
      <Story />
      <BmiTool onPlan={planWithCoach} />
      <BookCall key={goal} goal={goal} />
      <Testimonials />
      <Footer />
    </main>
  );
};

export default Home;
