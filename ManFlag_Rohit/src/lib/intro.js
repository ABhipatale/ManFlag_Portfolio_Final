import { useSyncExternalStore } from "react";

/** Tells the first screen when the loading animation has finished, so its headline starts at the right moment. */
let done = false;
const listeners = new Set();

export const finishIntro = () => {
  if (done) return;
  done = true;
  listeners.forEach((fn) => fn());
};

export const useIntroDone = () =>
  useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => done
  );

export const prefersCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
