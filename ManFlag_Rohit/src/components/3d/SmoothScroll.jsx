import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Lenis from "lenis";
import { prefersCalm } from "../../lib/intro";
import { setScroller } from "../../lib/scroll";

const SmoothScroll = () => {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith("/admin");

  useEffect(() => {
    if (isAdmin || prefersCalm()) return;
    const lenis = new Lenis({ lerp: 0.11, autoRaf: true });
    setScroller(lenis);
    return () => {
      setScroller(null);
      lenis.destroy();
    };
  }, [isAdmin]);

  return null;
};

export default SmoothScroll;
