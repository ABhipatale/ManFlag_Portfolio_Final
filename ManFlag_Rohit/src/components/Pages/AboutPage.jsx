import React from "react";
import About from "../Agence/About";
import Footer from "../Home/Footer";
import Navone from "../Home/Nav/Navone";
import Story from "../Projects/Story";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useLang } from "../../i18n/LanguageContext";

const AboutPage = () => {
  const { L } = useLang();
  usePageMeta({
    title: L("About Ganesh Waske and ManFlag Fitness, Karad", "गणेश वास्के आणि ManFlag Fitness, कराड"),
    description: L("The story of founder and head coach Ganesh Waske and the ManFlag Fitness gym in Kusur, near Karad.", "संस्थापक आणि मुख्य प्रशिक्षक गणेश वास्के आणि कराडजवळील कुसूर येथील ManFlag Fitness जिमची गोष्ट."),
  });
  return (
    <main className="bg-black text-white min-h-screen pt-14 md:pt-20">
      <Navone />
      <Story as="h1" />
      <About />
      <Footer />
    </main>
  );
};

export default AboutPage;
