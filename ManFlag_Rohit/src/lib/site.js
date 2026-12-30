/** One place for the gym's own details. Change them here and the whole website follows. */
export const GYM = {
  name: "ManFlag Fitness",
  phone: "+919730502098",
  phoneText: "+91 97305 02098",
  phone2: "+918598808598",
  phone2Text: "085988 08598",
  email: "waskeganesh890@gmail.com",
  address: "63Q2+6XX Bus Stop, Karad - Dhebewadi Rd, near Kusur, Kusur, Maharashtra 415103",
  addressMr: "63Q2+6XX बस स्टॉप, कराड - ढेबेवाडी रोड, कुसूर जवळ, कुसूर, महाराष्ट्र 415103",
  maps: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("63Q2+6XX Kusur, Maharashtra 415103")}`,
  // Paste the full profile address to show a link in the footer, e.g. "https://www.instagram.com/yourpage"
  socials: { Instagram: "", YouTube: "", Facebook: "" },
};

/** Opens WhatsApp with the message already written. The visitor still presses send. */
export const gymWhatsapp = (message) => `https://wa.me/${GYM.phone.replace("+", "")}?text=${encodeURIComponent(message)}`;

export const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/** False in a production build that still points at this computer: then the shop and admin stay hidden. */
export const SHOP_READY = import.meta.env.DEV || !/^$|localhost|127\.0\.0\.1/.test(import.meta.env.VITE_API_BASE_URL || "");
