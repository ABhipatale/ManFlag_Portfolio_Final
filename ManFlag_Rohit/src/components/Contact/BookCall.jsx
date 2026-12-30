import React from "react";
import { ArrowUpRight } from "lucide-react";
import { useWhatsappForm } from "../../hooks/useWhatsappForm";
import { useLang } from "../../i18n/LanguageContext";
import { GOALS } from "../../lib/goals";
import { GYM, today } from "../../lib/site";
import { btnRedOnWhite } from "../Site/buttons";
import { Field, GoalPicker, WhatsappNote } from "../Site/form";
import { Lines, Reveal } from "../Site/motion";

const BookCall = ({ goal = "", as = "h2" }) => {
  const { L, lang } = useLang();
  const { form, errors, link, set, bind, submit } = useWhatsappForm({
    start: { name: "", goal, date: "", time: "" },
    check: (f) => ({
      ...(!f.name.trim() && { name: L("Please enter your name.", "कृपया तुमचे नाव लिहा.") }),
      ...(!f.goal && { goal: L("Please choose a goal.", "कृपया ध्येय निवडा.") }),
      ...(!f.date && { date: L("Please choose a day.", "कृपया दिवस निवडा.") }),
      ...(!f.time && { time: L("Please choose a time.", "कृपया वेळ निवडा.") }),
    }),
    write: (f) => {
      const picked = GOALS.find((g) => g.key === f.goal);
      const locale = lang === "mr" ? "mr-IN" : "en-IN";
      const when = new Date(`${f.date}T${f.time}`);
      const day = when.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long" });
      const time = when.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
      return L(
        `Hi ManFlag Fitness, I would like to book a fitness call.\nName: ${f.name.trim()}\nGoal: ${picked.en}\nPreferred time: ${day}, ${time}`,
        `नमस्कार ManFlag Fitness, मला फिटनेस कॉल बुक करायचा आहे.\nनाव: ${f.name.trim()}\nध्येय: ${picked.mr}\nसोयीची वेळ: ${day}, ${time}`
      );
    },
  });

  const points = [
    [L("20 minutes, one to one", "२० मिनिटे, थेट संवाद"), L("Talk about where you are now and how much time you have.", "तुमची सध्याची स्थिती आणि तुमच्याकडे असलेला वेळ यावर बोलूया.")],
    [L("A plan made for you", "तुमच्यासाठी खास प्लॅन"), L("Training days and food targets that fit your routine.", "तुमच्या दिनचर्येला जमतील असे ट्रेनिंगचे दिवस आणि आहाराचे लक्ष्य.")],
    [L("Clear next steps", "पुढची स्पष्ट पावले"), L("Know what to work on first for fat loss, muscle or strength.", "फॅट लॉस, स्नायू किंवा ताकदीसाठी आधी कशावर काम करायचे ते समजेल.")],
  ];

  return (
    <section id="book-call" className="bg-white text-black px-5 sm:px-8 lg:px-12 py-20 md:py-28 lg:py-36">
      <div className="max-w-[1560px] mx-auto grid lg:grid-cols-12 gap-14 lg:gap-16">
        <div className="lg:col-span-6">
          <Lines as={as} className="display text-[clamp(2.9rem,8vw,8rem)]" lines={[L("Book your", "फिटनेस कॉल"), <span key="c" className="text-red-600">{L("fitness call", "बुक करा")}</span>]} />
          <ul className="mt-10 lg:mt-14 max-w-xl border-t-2 border-black">
            {points.map(([title, text], i) => (
              <Reveal as="li" key={i} delay={i * 80} className="py-5 border-b border-black/20">
                <p className="title text-xl lg:text-2xl">{title}</p>
                <p className="mt-1.5 text-base lg:text-lg text-black/75 leading-relaxed">{text}</p>
              </Reveal>
            ))}
          </ul>
          <address className="not-italic mt-8 max-w-xl text-base text-black/75 leading-relaxed">
            <a href={GYM.maps} target="_blank" rel="noreferrer" className="underline underline-offset-4 decoration-black/30 hover:text-red-700">{L(GYM.address, GYM.addressMr)}</a>
            <p className="mt-2">
              {L("Opens at 4 PM", "दुपारी ४ वाजता उघडते")}. <a href={`tel:${GYM.phone}`} className="font-semibold text-black whitespace-nowrap hover:text-red-700">{GYM.phoneText}</a>, <a href={`tel:${GYM.phone2}`} className="font-semibold text-black whitespace-nowrap hover:text-red-700">{GYM.phone2Text}</a>
            </p>
          </address>
        </div>

        <Reveal className="lg:col-span-6">
          <form noValidate onSubmit={submit} className="bg-[#f4f4f4] p-6 sm:p-10 lg:p-12 space-y-8">
            <Field label={L("Your name", "तुमचे नाव")} autoComplete="name" maxLength={80} {...bind("name")} />
            <GoalPicker value={form.goal} onChange={(v) => set("goal", v)} error={errors.goal} />
            <div className="grid sm:grid-cols-2 gap-8">
              <Field label={L("Day", "दिवस")} type="date" min={today()} {...bind("date")} />
              <Field label={L("Time", "वेळ")} type="time" {...bind("time")} />
            </div>
            <button type="submit" className={`${btnRedOnWhite} w-full min-h-14!`}>
              {L("Continue on WhatsApp", "WhatsApp वर पुढे जा")} <ArrowUpRight size={18} className="transition-transform duration-300 group-hover:rotate-45" />
            </button>
            <WhatsappNote link={link} />
          </form>
        </Reveal>
      </div>
    </section>
  );
};

export default BookCall;
