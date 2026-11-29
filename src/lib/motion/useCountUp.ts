"use client";

import { useEffect, useRef, useState } from "react";
import { formatCount, parseCount } from "./count";

const DURATION_MS = 700;

/**
 * Counts a figure up once, the first time it scrolls into view. The server HTML (and so screen
 * readers, no-JS and reduced-motion users) always carries the final value; the hook only
 * overrides what is drawn during the tween and hands back to `value` when it ends. Figures that
 * are already on screen at load, ambiguous ones and later changes of `value` are shown as is.
 */
export function useCountUp<T extends HTMLElement>(value: string) {
  const ref = useRef<T>(null);
  const [tween, setTween] = useState<string | null>(null);
  const done = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || done.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;
    const parts = parseCount(value);
    if (!parts || parts.target === 0) return;
    if (el.getBoundingClientRect().top < window.innerHeight) {
      done.current = true;
      return;
    }

    let raf = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      io.disconnect();
      done.current = true;
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / DURATION_MS);
        const eased = 1 - Math.pow(1 - t, 3);
        if (t < 1) {
          setTween(formatCount(parts, parts.target * eased));
          raf = requestAnimationFrame(step);
        } else {
          setTween(null);
        }
      };
      raf = requestAnimationFrame(step);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      if (done.current) setTween(null);
    };
  }, [value]);

  return { ref, text: tween ?? value };
}
