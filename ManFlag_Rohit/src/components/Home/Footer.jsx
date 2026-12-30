import React from "react";
import { ArrowUp, ArrowUpRight, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import { useLang } from "../../i18n/LanguageContext";
import { menuItems } from "../../lib/menu";
import { scrollToTop } from "../../lib/scroll";
import { GYM, gymWhatsapp, SHOP_READY } from "../../lib/site";
import AdminFooterLink from "../Shop/AdminFooterLink";
import { btnLine, btnRed } from "../Site/buttons";
import HeavyWord from "./HeavyWord";

export default function Footer() {
  const { L } = useLang();
  const link = "inline-flex items-center min-h-11 text-lg text-white/85 hover:text-red-500 transition-colors duration-300";
  const head = "text-base text-white/60 mb-2";

  return (
    <footer className="bg-[#080808] text-white border-t border-white/15 overflow-hidden pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
      <Link to="/BookCall" className="group block bg-red-600 text-white hover:bg-white hover:text-black transition-colors duration-500">
        <span className="max-w-[1560px] mx-auto px-5 sm:px-8 lg:px-12 py-9 lg:py-14 flex items-center justify-between gap-6">
          <span className="display text-[clamp(1.9rem,6vw,5.6rem)]">{L("Start today", "आजच सुरुवात करा")}</span>
          <ArrowUpRight className="shrink-0 w-12 h-12 lg:w-20 lg:h-20 transition-transform duration-500 ease-lift group-hover:rotate-45" />
        </span>
      </Link>

      <div className="max-w-[1560px] mx-auto px-5 sm:px-8 lg:px-12">
        <div className="py-14 lg:py-20 grid sm:grid-cols-2 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6">
            <p className="title text-2xl lg:text-4xl max-w-[22ch]">{L("Strength, discipline and real body transformations since 2018.", "ताकद, शिस्त आणि खरे बॉडी ट्रान्सफॉर्मेशन, २०१८ पासून.")}</p>
            {SHOP_READY && (
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/shop" className={btnRed}><ShoppingBag size={18} /> {L("See all products", "सर्व प्रॉडक्ट्स पाहा")}</Link>
                <Link to="/track-order" className={btnLine}>{L("Track order", "ऑर्डर पाहा")}</Link>
              </div>
            )}
          </div>
          <nav aria-label={L("Footer menu", "फूटर मेनू")} className="lg:col-span-2">
            <p className={head}>{L("Pages", "पाने")}</p>
            <ul>{menuItems.map((item) => <li key={item.path}><Link to={item.path} className={link}>{L(item.en, item.mr)}</Link></li>)}</ul>
          </nav>
          <div className="lg:col-span-4">
            <p className={head}>{L("Visit or call", "भेट द्या किंवा कॉल करा")}</p>
            <a href={GYM.maps} target="_blank" rel="noreferrer" className="block text-lg text-white/85 leading-relaxed hover:text-red-500 transition-colors duration-300">{L(GYM.address, GYM.addressMr)}</a>
            <p className="mt-2 text-lg text-white/85">{L("Opens at 4 PM", "दुपारी ४ वाजता उघडते")}</p>
            <ul className="mt-2 flex flex-wrap gap-x-6">
              <li><a href={`tel:${GYM.phone}`} className={link}>{GYM.phoneText}</a></li>
              <li><a href={`tel:${GYM.phone2}`} className={link}>{GYM.phone2Text}</a></li>
              <li><a href={gymWhatsapp(L("Hi ManFlag Fitness, I have a question.", "नमस्कार ManFlag Fitness, मला एक प्रश्न विचारायचा आहे."))} target="_blank" rel="noreferrer" className={link}>WhatsApp</a></li>
              <li><a href={`mailto:${GYM.email}`} className={link}>{L("Email", "ईमेल")}</a></li>
              {Object.entries(GYM.socials).filter(([, url]) => url).map(([name, url]) => (
                <li key={name}><a href={url} target="_blank" rel="noreferrer" className={link}>{name}</a></li>
              ))}
            </ul>
          </div>
        </div>

        <HeavyWord className="text-[14.4vw] min-[1560px]:text-[14rem] leading-[0.8]! whitespace-nowrap pb-[0.12em]" />

        <div className="border-t border-white/15 py-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-sm text-white/65">
          <span>© {new Date().getFullYear()} ManFlag Fitness</span>
          <span>{L("Designed and crafted by", "डिझाइन आणि निर्मिती")} <span className="text-white/90">abnexa.in</span></span>
          {SHOP_READY && <AdminFooterLink />}
          <button type="button" onClick={scrollToTop} className="inline-flex items-center gap-2 min-h-11 text-white/90 hover:text-red-500 transition-colors duration-300 cursor-pointer md:mr-20">
            {L("Back to top", "वर जा")} <ArrowUp size={16} />
          </button>
        </div>
      </div>
    </footer>
  );
}
