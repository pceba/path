"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { trailPath, type Point } from "./trail-path";
import styles from "./trail.module.css";

/**
 * Draws one dotted route behind its children: from `[data-trail-start]`, through every
 * `[data-stop]`, down to the middle of the bottom edge, where the closing scene picks it up. The
 * path is measured in the browser, so it follows the text at any width; it is absolute and hidden
 * from assistive tech, so it moves nothing. The green line follows the scroll in CSS alone.
 */
export function RouteTrail({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [trail, setTrail] = useState<{ w: number; h: number; d: string } | null>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const measure = () => {
      const box = root.getBoundingClientRect();
      const center = (el: Element): Point => {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
      };
      const stops = [...root.querySelectorAll("[data-stop]")].map(center);
      const start = root.querySelector("[data-trail-start]")?.getBoundingClientRect();
      if (!start || !stops.length) return;
      const next = {
        w: Math.round(box.width),
        h: Math.round(box.height),
        d: trailPath({
          width: box.width,
          height: box.height,
          startY: start.bottom - box.top + 14,
          stops,
          bends: root.querySelectorAll('[data-stop="stage"]').length,
        }),
      };
      setTrail((t) => (t?.d === next.d && t.h === next.h ? t : next));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={styles.root}>
      {trail ? (
        <svg
          className={styles.svg}
          viewBox={`0 0 ${trail.w} ${trail.h}`}
          aria-hidden="true"
          focusable="false"
          data-testid="route-trail"
        >
          <mask
            id="route-trail-mask"
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={trail.w}
            height={trail.h}
          >
            <path className={styles.reveal} d={trail.d} pathLength={1} />
          </mask>
          <path className={styles.ahead} d={trail.d} />
          <path className={styles.walked} d={trail.d} mask="url(#route-trail-mask)" />
        </svg>
      ) : null}
      {children}
    </div>
  );
}
