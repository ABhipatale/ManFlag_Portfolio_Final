import React, { useEffect, useRef, useState } from "react";
import { useLang } from "../../i18n/LanguageContext";
import { Lines, Photo, Reveal } from "../Site/motion";

const chapters = [
  {
    photo: "founder-portrait",
    en: ["From passion to purpose", "Driven by discipline and a love for fitness, I turned my own journey of strength and self-belief into my profession. Training is not just about lifting weights. It builds confidence, consistency and character. Every session is a step toward a stronger mind."],
    mr: ["आवडीतून ध्येयाकडे", "शिस्त आणि फिटनेसच्या आवडीतून मी माझ्या ताकदीच्या आणि आत्मविश्वासाच्या प्रवासालाच माझा व्यवसाय बनवले. ट्रेनिंग म्हणजे फक्त वजन उचलणे नाही. त्यातून आत्मविश्वास, सातत्य आणि चारित्र्य घडते. प्रत्येक सेशन म्हणजे अधिक मजबूत मनाकडे टाकलेले एक पाऊल."],
  },
  {
    photo: "founder-flex",
    en: ["Strength meets resilience", "True fitness is a balance of physical strength, a tough mind and a disciplined life. With modern training methods and personal programs, I help people reshape their bodies and go past their limits. What matters to me is real results that last."],
    mr: ["ताकद आणि चिकाटी", "खरा फिटनेस म्हणजे शरीराची ताकद, कणखर मन आणि शिस्तबद्ध जीवन यांचा समतोल. आधुनिक ट्रेनिंग पद्धती आणि प्रत्येकासाठी वेगळ्या प्रोग्राममधून मी लोकांना शरीर घडवायला आणि स्वतःच्या मर्यादा ओलांडायला मदत करतो. माझ्यासाठी टिकणारा, खरा रिझल्ट महत्त्वाचा आहे."],
  },
  {
    photo: "founder-focus",
    en: ["Leading by example", "From beginners to advanced athletes, I want this to be a place where effort has a purpose. Every transformation pushes me to work harder, coach better and lead by example. Fitness is not a destination. It is a way of life."],
    mr: ["स्वतःच्या उदाहरणातून", "नवीन सुरुवात करणाऱ्यांपासून अनुभवी खेळाडूंपर्यंत, सगळ्यांच्या मेहनतीला दिशा मिळेल अशी ही जागा असावी, हे माझे ध्येय आहे. प्रत्येक बदल मला अधिक मेहनत करायला, अधिक चांगले शिकवायला आणि स्वतः उदाहरण बनायला प्रेरणा देतो. फिटनेस हे शेवटचे ठिकाण नाही. ती जगण्याची पद्धत आहे."],
  },
];

export default function Story({ as = "h2" }) {
  const { L } = useLang();
  const [active, setActive] = useState(0);
  const items = useRef([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number(e.target.dataset.index))),
      { rootMargin: "-50% 0px -49% 0px" }
    );
    items.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="bg-black text-white px-5 sm:px-8 lg:px-12 py-20 md:py-28">
      <div className="max-w-[1560px] mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
          <Lines as={as} className="display text-[clamp(3.2rem,13vw,13rem)]" lines={[<React.Fragment key="s"><span className="text-red-600">{L("My", "माझी")}</span> {L("story", "गोष्ट")}</React.Fragment>]} />
          <Reveal className="pb-3">
            <p className="text-xl font-bold">{L("Ganesh Waske", "गणेश वास्के")}</p>
            <p className="text-white/70">{L("Founder and head coach", "संस्थापक आणि मुख्य प्रशिक्षक")}</p>
          </Reveal>
        </div>

        <div className="mt-10 lg:mt-16 grid lg:grid-cols-12 gap-10 lg:gap-16">
          <div className="hidden lg:block lg:col-span-5">
            <div className="sticky top-24 h-[calc(100vh-9rem)] min-h-[480px] overflow-hidden bg-[#0a0a0a]">
              {chapters.map((c, i) => (
                <div key={c.photo} className={`absolute inset-0 transition-[clip-path] duration-1000 ease-lift ${i <= active ? "[clip-path:inset(0)]" : "[clip-path:inset(0_0_100%_0)]"}`}>
                  <Photo name={c.photo} sizes="40vw" alt={i === 0 ? L("Ganesh Waske in the gym", "जिममध्ये गणेश वास्के") : ""} className={`object-top transition-[scale] duration-[1.4s] ease-lift ${i === active ? "scale-100" : "scale-110"}`} />
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7">
            {chapters.map((c, i) => {
              const [title, text] = L(c.en, c.mr);
              return (
                <article key={c.photo} data-index={i} ref={(el) => { items.current[i] = el; }} className="lg:min-h-[78vh] flex flex-col justify-center pb-16 last:pb-0 lg:pb-0">
                  <div className="lg:hidden aspect-[4/5] overflow-hidden mb-6 bg-[#0a0a0a]">
                    <Photo name={c.photo} sizes="100vw" alt="" className="object-top" />
                  </div>
                  <Lines as="h3" className="display text-[clamp(2rem,5vw,4.6rem)]" lines={[title]} />
                  <Reveal as="p" className="mt-6 max-w-2xl text-lg lg:text-[1.35rem] text-white/80 leading-relaxed">{text}</Reveal>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
