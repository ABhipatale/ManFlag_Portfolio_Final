import React from "react";
import BookCall from "../Contact/BookCall";
import Footer from "../Home/Footer";
import Navone from "../Home/Nav/Navone";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useLang } from "../../i18n/LanguageContext";

export default function BookingPage() {
  const { L } = useLang();
  usePageMeta({
    title: L("Book a Fitness Call | ManFlag Fitness", "फिटनेस कॉल बुक करा | ManFlag Fitness"),
    description: L("Talk to a coach at ManFlag Fitness, Kusur, Karad about your goal, training days and food.", "तुमचे ध्येय, ट्रेनिंग आणि आहार याबद्दल ManFlag Fitness, कुसूर, कराड येथील प्रशिक्षकाशी बोला."),
  });
  return (
    <main className="bg-white pt-12">
      <Navone />
      <BookCall as="h1" />
      <Footer />
    </main>
  );
}
