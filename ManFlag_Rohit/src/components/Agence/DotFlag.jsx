import React, { useEffect, useRef } from "react";

// 5 x 7 dot letters, one string per row
const LETTERS = {
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  N: ["10001", "11001", "11001", "10101", "10011", "10011", "10001"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
};
const WORD = "MANFLAG";
const COLS = 47;
const ROWS = 11;
const START = { col: 0, row: 5 }; // the one dot it all begins from
const GROW_MS = 2600;
const MIN_HEIGHT = 130; // a smaller gap than this stays empty

const isLetter = (col, row) => {
  const x = col - 3;
  const y = row - 2;
  if (x < 0 || y < 0 || y > 6) return false;
  return LETTERS[WORD[Math.floor(x / 6)]]?.[y][x % 6] === "1";
};

const DOTS = Array.from({ length: COLS * ROWS }, (_, i) => {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  const far = Math.hypot(col - START.col, (row - START.row) * 2) / COLS;
  return { col, row, white: isLetter(col, row), delay: Math.min(far, 1) * 0.62, px: 0, py: 0 };
});

const easeOut = (t) => 1 - (1 - t) ** 4;

/**
 * One dot becomes hundreds and they form a waving MANFLAG flag.
 * Fills only the empty space between its parent and `belowRef`, so it never moves the layout.
 */
const DotFlag = ({ belowRef }) => {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const above = canvas.previousElementSibling;
    const below = belowRef.current;
    const section = canvas.closest("section");
    const ctx = canvas.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mouse = { x: -9999, y: -9999 };
    let width = 0;
    let height = 0;
    let frame = 0;
    let began = 0;
    let visible = false;

    const draw = (now) => {
      ctx.clearRect(0, 0, width, height);
      const step = Math.min(width / (COLS + 1), height / (ROWS + 6));
      const top = (height - step * (ROWS - 1)) / 2;
      const time = still.matches ? 0.6 : now / 1000;
      const age = still.matches ? 1 : (now - began) / GROW_MS;
      const reach = step * 5;
      const x0 = step * (START.col + 0.5);
      const y0 = top + START.row * step;

      for (const dot of DOTS) {
        const first = dot.col === START.col && dot.row === START.row;
        const grown = first ? 1 : easeOut(Math.min(Math.max((age - 0.1 - dot.delay * 0.8) / 0.4, 0), 1));
        if (!grown) continue;

        // The cloth is held on the left and moves more towards the free end
        const loose = Math.min(dot.col / 14, 1);
        const phase = dot.col * 0.27 + dot.row * 0.09 - time * 2.3;
        const wave = Math.sin(phase) * loose;
        const light = Math.cos(phase) * loose;
        const x = x0 + (step * (dot.col + 0.5) + light * step * 0.16 - x0) * grown;
        const y = y0 + (top + dot.row * step + wave * step * 1.15 - y0) * grown;

        // Dots step aside for the pointer, then drift back
        const dx = x - mouse.x;
        const dy = y - mouse.y;
        const dist = Math.hypot(dx, dy) || 1;
        const push = dist < reach ? (1 - dist / reach) ** 2 * step * 2.4 : 0;
        dot.px += ((dx / dist) * push - dot.px) * 0.14;
        dot.py += ((dy / dist) * push - dot.py) * 0.14;

        const size = step * (dot.white ? 0.37 : 0.27) * (1 + light * 0.2);
        ctx.globalAlpha = (dot.white ? 0.86 : 0.68) + light * (dot.white ? 0.14 : 0.3);
        ctx.fillStyle = dot.white ? "#fff" : "#e30613";
        ctx.beginPath();
        ctx.arc(x + dot.px, y + dot.py, size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now) => {
      began ||= now;
      draw(now);
      frame = visible && height && !still.matches ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!frame && visible && height) frame = requestAnimationFrame(loop);
    };

    const measure = () => {
      const textBottom = above.offsetTop + above.offsetHeight;
      const origin = canvas.parentElement.getBoundingClientRect().top;
      const gap = below.getBoundingClientRect().top - origin - textBottom;
      const wide = window.matchMedia("(min-width: 1024px)").matches;
      width = canvas.parentElement.clientWidth;
      height = wide && gap >= MIN_HEIGHT ? Math.round(gap) : 0;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.top = `${textBottom}px`;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (height && began) draw(performance.now());
      start();
    };

    const onMove = (e) => {
      if (e.pointerType === "touch") return;
      const box = canvas.getBoundingClientRect();
      mouse.x = e.clientX - box.left;
      mouse.y = e.clientY - box.top;
    };
    const onLeave = () => { mouse.x = mouse.y = -9999; };

    const sizes = new ResizeObserver(measure);
    [section, above, below].forEach((el) => sizes.observe(el));
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    }, { threshold: 0.35 });
    seen.observe(canvas);
    section.addEventListener("pointermove", onMove);
    section.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      seen.disconnect();
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
    };
  }, [belowRef]);

  return <canvas ref={ref} aria-hidden="true" className="absolute left-0 h-0 pointer-events-none" />;
};

export default DotFlag;
