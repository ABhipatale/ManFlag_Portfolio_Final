import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/** A small red dot that trails the mouse and grows over things that can be clicked. */
const Cursor = () => {
  const { pathname } = useLocation();
  const off = pathname.startsWith("/admin");
  const ref = useRef(null);

  useEffect(() => {
    const dot = ref.current;
    if (!dot || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let x = 0, y = 0, tx = 0, ty = 0, size = 1, target = 1, frame = 0;

    const draw = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      size += (target - size) * 0.18;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${size})`;
      const still = Math.abs(tx - x) + Math.abs(ty - y) < 0.2 && Math.abs(target - size) < 0.01;
      frame = still ? 0 : requestAnimationFrame(draw); // sleeps when the mouse rests
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const onMove = (e) => {
      if (!dot.style.opacity) {
        x = e.clientX;
        y = e.clientY;
        dot.style.opacity = 1;
      }
      tx = e.clientX;
      ty = e.clientY;
      target = e.target.closest?.("a, button, label, [role='button']") ? 4 : 1;
      wake();
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(frame);
    };
  }, [off]);

  if (off) return null;
  return <div ref={ref} aria-hidden="true" className="fixed -top-1.5 -left-1.5 w-3 h-3 rounded-full bg-red-600/70 mix-blend-screen pointer-events-none z-[9999] opacity-0" />;
};

export default Cursor;
