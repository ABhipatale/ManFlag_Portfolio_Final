import React from "react";
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Footer from "../Home/Footer";
import Navone from "../Home/Nav/Navone";
import { btnRedOnWhite } from "../Site/buttons";
import { Field, GoalPicker, WhatsappNote } from "../Site/form";
import { Lines, Reveal } from "../Site/motion";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useWhatsappForm } from "../../hooks/useWhatsappForm";
import { useLang } from "../../i18n/LanguageContext";
import { GOALS } from "../../lib/goals";
import { GYM, gymWhatsapp } from "../../lib/site";

export default function Contact() {
  const { L } = useLang();
  usePageMeta({
    title: L("Contact | ManFlag Fitness, Kusur, Karad", "संपर्क | ManFlag Fitness, कुसूर, कराड"),
    description: L("Phone, WhatsApp, address and directions for ManFlag Fitness gym in Kusur, near Karad.", "कराडजवळील कुसूर येथील ManFlag Fitness जिमचा फोन, WhatsApp, पत्ता आणि दिशा."),
  });
  const { form, errors, link, set, bind, submit } = useWhatsappForm({
    start: { name: "", goal: "", message: "" },
    check: (f) => ({
      ...(!f.name.trim() && { name: L("Please enter your name.", "कृपया तुमचे नाव लिहा.") }),
      ...(!f.message.trim() && { message: L("Please write a short message.", "कृपया छोटा मेसेज लिहा.") }),
    }),
    write: (f) => {
      const picked = GOALS.find((g) => g.key === f.goal);
      return L(
        `Hi ManFlag Fitness, my name is ${f.name.trim()}.${picked ? `\nGoal: ${picked.en}` : ""}\n${f.message.trim()}`,
        `नमस्कार ManFlag Fitness, माझे नाव ${f.name.trim()}.${picked ? `\nध्येय: ${picked.mr}` : ""}\n${f.message.trim()}`
      );
    },
  });

  const ways = [
    [MessageCircle, "WhatsApp", GYM.phoneText, gymWhatsapp(L("Hi ManFlag Fitness, I have a question.", "नमस्कार ManFlag Fitness, मला एक प्रश्न विचारायचा आहे."))],
    [Phone, L("Call", "कॉल करा"), GYM.phoneText, `tel:${GYM.phone}`],
    [Phone, L("Second number", "दुसरा नंबर"), GYM.phone2Text, `tel:${GYM.phone2}`],
    [Mail, L("Email", "ईमेल"), GYM.email, `mailto:${GYM.email}`],
    [MapPin, L("Directions", "पत्ता"), L(GYM.address, GYM.addressMr), GYM.maps],
  ];

  return (
    <main className="bg-white text-black">
      <Navone />
      <section className="px-5 sm:px-8 lg:px-12 pt-28 md:pt-40 pb-20 md:pb-28">
        <div className="max-w-[1560px] mx-auto">
          <Lines as="h1" className="display text-[clamp(3.2rem,13vw,13rem)]" lines={[L("Get in", "संपर्कात"), <span key="t" className="text-red-600">{L("touch", "राहा")}</span>]} />
          <div className="mt-12 lg:mt-20 grid lg:grid-cols-12 gap-14 lg:gap-16">
            <div className="lg:col-span-6">
              <ul className="border-t-2 border-black">
                {ways.map(([Icon, label, value, href], i) => (
                  <Reveal as="li" key={label} delay={i * 60} className="border-b border-black/20">
                    <a href={href} {...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" })} className="group flex items-start gap-5 py-5 transition-colors duration-300 hover:text-red-700">
                      <Icon size={24} className="shrink-0 mt-1 text-red-600" />
                      <span className="flex-1 min-w-0">
                        <span className="block text-base text-black/70">{label}</span>
                        <span className="title block text-xl lg:text-2xl break-words">{value}</span>
                      </span>
                      <ArrowUpRight size={22} className="shrink-0 mt-1 transition-transform duration-300 group-hover:rotate-45" />
                    </a>
                  </Reveal>
                ))}
              </ul>
              <p className="mt-6 text-lg font-semibold">{L("Opens at 4 PM", "दुपारी ४ वाजता उघडते")}</p>
            </div>

            <Reveal className="lg:col-span-6 bg-red-600 p-2 self-start">
              <form noValidate onSubmit={submit} className="bg-white p-5 sm:p-9 space-y-8">
                <h2 className="title text-2xl lg:text-3xl">{L("Write to us", "आम्हाला लिहा")}</h2>
                <Field label={L("Your name", "तुमचे नाव")} autoComplete="name" maxLength={80} {...bind("name")} />
                <GoalPicker value={form.goal} onChange={(v) => set("goal", v)} error={errors.goal} />
                <Field label={L("Message", "मेसेज")} multiline rows={3} maxLength={600} {...bind("message")} />
                <button type="submit" className={`${btnRedOnWhite} w-full min-h-14!`}>
                  {L("Continue on WhatsApp", "WhatsApp वर पुढे जा")} <ArrowUpRight size={18} className="transition-transform duration-300 group-hover:rotate-45" />
                </button>
                <WhatsappNote link={link} />
              </form>
            </Reveal>
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
