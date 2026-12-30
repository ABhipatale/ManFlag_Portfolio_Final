import { finishIntro } from "./intro";

const SHORTEST = 1250; // the third plate is on the bar
const LONGEST = 3000; // never keep a visitor waiting longer than this
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Lifts the loading screen from index.html once the fonts and the first photo are ready. */
export async function liftLoader() {
  const root = document.documentElement;
  if (!root.classList.contains("show-loader")) return finishIntro();

  const left = (ms) => Math.max(0, ms - performance.now());
  const photo = document.querySelector("[data-first-photo]");
  const ready = Promise.allSettled([document.fonts.ready, photo?.decode?.()]);
  await Promise.all([wait(left(SHORTEST)), Promise.race([ready, wait(left(LONGEST))])]);

  const loader = document.getElementById("loader");
  loader.classList.add("lift");
  setTimeout(finishIntro, 380);
  await wait(1150);
  root.classList.remove("show-loader");
  loader.remove();
}
