"use client";

import { useEffect, useRef } from "react";

type RevealOptions = {
  /** Delay in ms before this element animates (single element). */
  delay?: number;
  /** Treat the element as a group: its children reveal one after another (see motion.css). */
  stagger?: boolean;
};

/**
 * Scroll reveal. Content is always in the server HTML and fully visible without JavaScript or
 * under `prefers-reduced-motion`. Only after hydration, an element that is still below the fold is
 * marked `data-reveal="out"` (or `data-reveal-stagger="out"`, see motion.css) and flipped to
 * `"in"` once it scrolls into view. Elements already on screen at load never hide: no flash.
 */
export function useReveal<T extends HTMLElement>({
  delay = 0,
  stagger = false,
}: RevealOptions = {}) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    const key = stagger ? "revealStagger" : "reveal";
    if (delay) el.style.setProperty("--reveal-delay", `${delay}ms`);
    el.dataset[key] = "out";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        el.dataset[key] = "in";
        io.disconnect();
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [delay, stagger]);

  return ref;
}
