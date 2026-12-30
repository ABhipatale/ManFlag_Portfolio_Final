import React, { useEffect, useRef, useState } from "react";
import { useScrollProgress, useSeen } from "../../hooks/useMotion";
import { prefersCalm } from "../../lib/intro";
import { PHOTOS, photoSet, photoSrc } from "../../lib/photos";

/** Fades and lifts its content in, once. */
export function Reveal({ as: Tag = "div", delay = 0, className = "", style, ...props }) {
  const [ref, seen] = useSeen();
  return <Tag ref={ref} className={`reveal ${seen ? "is-in" : ""} ${className}`} style={{ "--delay": `${delay}ms`, ...style }} {...props} />;
}

/** A headline whose lines rise one after another. `ready` can hold it back until the loader is gone. */
export function Lines({ as: Tag = "h2", lines, className = "", ready = true, ...props }) {
  const [ref, seen] = useSeen();
  return (
    <Tag ref={ref} className={`${seen && ready ? "is-in" : ""} ${className}`} {...props}>
      {lines.map((line, i) => (
        <span key={i} className="line" style={{ "--i": i }}>
          <span>{line}</span>{" "}
        </span>
      ))}
    </Tag>
  );
}

/** Responsive photo with its space reserved, so the page never jumps while loading. */
export function Photo({ name, alt = "", sizes = "100vw", eager = false, className = "", ...props }) {
  const [width, height] = PHOTOS[name];
  return (
    <img
      src={photoSrc(name)}
      srcSet={photoSet(name)}
      sizes={sizes}
      width={width}
      height={height}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={`w-full h-full object-cover ${className}`}
      {...props}
    />
  );
}

/** Opens like a gym shutter being pulled down. */
export function Shutter({ delay = 0, className = "", ...props }) {
  const [ref, seen] = useSeen();
  return (
    <div ref={ref} className={className}>
      <div className={`shutter w-full h-full overflow-hidden ${seen ? "is-in" : ""}`} style={{ "--delay": `${delay}ms` }} {...props} />
    </div>
  );
}

/** Words light up one by one as the visitor scrolls through the text. */
export function LitText({ text, className = "" }) {
  const words = text.split(" ");
  const [lit, setLit] = useState(0);
  const ref = useScrollProgress((p) => setLit(Math.round(p * words.length)), { from: 0.88, to: 0.5 });
  return (
    <p ref={ref} className={className}>
      {words.map((word, i) => (
        <span key={i} className={`transition-colors duration-300 ${i < lit ? "text-white" : "text-white/35"}`}>{word} </span>
      ))}
    </p>
  );
}

export function Counter({ to, suffix = "" }) {
  const [ref, seen] = useSeen();
  const out = useRef(null);
  useEffect(() => {
    if (!seen || prefersCalm()) return;
    let frame;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / 1500);
      out.current.textContent = Math.round(to * (1 - (1 - t) ** 4));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [seen, to]);
  return <span ref={ref} className="tabular-nums"><span ref={out}>{to}</span>{suffix}</span>;
}

/** Endless line of words. The second copy is only there to close the loop. */
export function Marquee({ items, speed = 32, className = "", separator }) {
  return (
    <div className={`marquee overflow-hidden select-none ${className}`}>
      <div className="animate-marquee" style={{ "--speed": `${speed}s` }}>
        {[0, 1].map((copy) => (
          <div key={copy} aria-hidden={copy === 1} className="flex shrink-0 items-center whitespace-nowrap">
            {[...items, ...items].map((item, i) => (
              <span key={i} aria-hidden={i >= items.length} className="flex items-center">{item}{separator}</span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
