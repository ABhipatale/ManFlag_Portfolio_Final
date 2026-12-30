import React, { useEffect, useRef } from "react";
import { prefersCalm } from "../../lib/intro";

// Heights are in em, so the letters weigh the same at every screen size
const DROP = 0.5; // where they fall from on arrival
const HOLD = 0.3; // how high the pointer lifts them
const GRAVITY = 10;
const BOUNCE = 0.38;
const TOSS = 2.1; // push of the wave that runs through the word
const GAP_MS = 95; // from one letter to the next
const REST_MS = 6500; // quiet time between two waves

/** The big MANFLAG: letters land like weights, the pointer lifts them, and they drop again. */
const HeavyWord = ({ className = "" }) => {
  const ref = useRef(null);

  useEffect(() => {
    if (prefersCalm()) return;
    const word = ref.current;
    const letters = [...word.children].map((el) => ({ el, y: DROP, speed: 0, hold: 0, wait: 0 }));
    let frame = 0;
    let last = 0;
    let nextWave = Infinity;
    let landed = false;
    word.classList.add("is-waiting");

    const near = (clientX) => letters.map(({ el }) => {
      const box = el.getBoundingClientRect();
      return Math.max(0, 1 - Math.abs(clientX - box.left - box.width / 2) / (box.width * 2.2));
    });

    const move = (letter, dt) => {
      if (letter.hold > 0.02) {
        letter.speed += ((letter.hold - letter.y) * 130 - letter.speed * 13) * dt;
        letter.y += letter.speed * dt;
      } else if (letter.y > 0 || letter.speed > 0) {
        letter.speed -= GRAVITY * dt;
        letter.y += letter.speed * dt;
        if (letter.y <= 0) {
          letter.y = 0;
          letter.speed = letter.speed < -0.5 ? -letter.speed * BOUNCE : 0;
        }
      }
      letter.el.style.setProperty("--y", Math.max(letter.y, 0).toFixed(4));
    };

    const loop = (now) => {
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      if (now > nextWave) {
        nextWave = now + REST_MS;
        if (letters.every((letter) => !letter.hold)) letters.forEach((letter, i) => { letter.toss = now + i * GAP_MS; });
      }
      for (const letter of letters) {
        if (now < letter.wait) continue;
        if (letter.wait) {
          letter.wait = 0;
          letter.el.classList.add("is-in");
        }
        if (now > letter.toss) {
          letter.toss = undefined;
          if (!letter.hold && letter.y < 0.02) letter.speed = TOSS;
        }
        move(letter, dt);
      }
      frame = requestAnimationFrame(loop);
    };

    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (!entry.isIntersecting) return;
      last = performance.now();
      if (!landed) {
        landed = true;
        letters.forEach((letter, i) => { letter.wait = last + 1 + i * GAP_MS; });
      }
      nextWave = last + REST_MS / 2;
      frame = requestAnimationFrame(loop);
    }, { threshold: 0.4 });
    seen.observe(word);

    const onMove = (e) => {
      if (e.pointerType === "touch") return;
      near(e.clientX).forEach((n, i) => { letters[i].hold = n ** 1.5 * HOLD; });
    };
    const onLeave = () => letters.forEach((letter) => { letter.hold = 0; });
    const onTap = (e) => {
      if (e.pointerType !== "touch") return;
      near(e.clientX).forEach((n, i) => { if (n > 0.1) letters[i].speed = TOSS * 1.15 * n; });
    };
    word.addEventListener("pointermove", onMove, { passive: true });
    word.addEventListener("pointerleave", onLeave);
    word.addEventListener("pointerdown", onTap, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      word.removeEventListener("pointermove", onMove);
      word.removeEventListener("pointerleave", onLeave);
      word.removeEventListener("pointerdown", onTap);
    };
  }, []);

  return (
    <p ref={ref} aria-hidden="true" className={`heavy-word display latin ${className}`}>
      {[..."MANFLAG"].map((letter, i) => (
        <span key={i} data-letter={letter} className={`heavy-letter ${i < 3 ? "text-red-600" : ""}`}><span>{letter}</span></span>
      ))}
    </p>
  );
};

export default HeavyWord;
