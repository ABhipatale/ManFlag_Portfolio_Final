import { useEffect, useRef, useState } from "react";
import { prefersCalm } from "../lib/intro";

/** True once the element has come into view, and it stays true. */
export function useSeen(margin = "0px 0px -12% 0px") {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (seen || !ref.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setSeen(true), { rootMargin: margin });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [seen, margin]);
  return [ref, seen];
}

/**
 * Calls onProgress(0…1) while the element travels through the screen: 0 when its top reaches `from`
 * (as a part of the screen height), 1 when its bottom reaches `to`. Works only while it is visible.
 */
export function useScrollProgress(onProgress, { from = 1, to = 0 } = {}) {
  const ref = useRef(null);
  const callback = useRef(onProgress);
  useEffect(() => {
    callback.current = onProgress;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersCalm()) {
      callback.current(to === 0 && from <= 0 ? 0 : 1, true);
      return;
    }
    let frame = 0;
    const measure = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const height = window.innerHeight;
      const distance = box.height + (from - to) * height;
      callback.current(Math.min(1, Math.max(0, (from * height - box.top) / distance)), false);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const observer = new IntersectionObserver(([entry]) => {
      window.removeEventListener("scroll", onScroll);
      if (entry.isIntersecting) window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    });
    observer.observe(el);
    window.addEventListener("resize", onScroll);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [from, to]);
  return ref;
}
