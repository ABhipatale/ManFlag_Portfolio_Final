/** The smooth scroller registers itself here, so any button can scroll without fighting it. */
let lenis = null;
const GAP = 72; // room for the menu bar
export const setScroller = (instance) => {
  lenis = instance;
};

export const scrollToElement = (el) => {
  if (!el) return;
  // Products that load on the way can push the target down, so check once more on arrival
  const settle = () => Math.abs(el.getBoundingClientRect().top - GAP) > 8 && lenis?.scrollTo(el, { offset: -GAP, duration: 0.5 });
  if (lenis) lenis.scrollTo(el, { offset: -GAP, duration: 1.1, onComplete: settle });
  else el.scrollIntoView({ behavior: "smooth", block: "start" });
};

export const jumpToTop = () => {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
  window.scrollTo(0, 0);
};

export const scrollToTop = () => (lenis ? lenis.scrollTo(0, { duration: 1.4 }) : window.scrollTo({ top: 0, behavior: "smooth" }));
export const holdScroll = (hold) => {
  if (lenis) lenis[hold ? "stop" : "start"]();
  document.documentElement.classList.toggle("hold-scroll", hold);
};
