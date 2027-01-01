"use client";

import { useEffect, useRef } from "react";
import { guideScrollCoordinator } from "./guideScrollCoordinator";
import styles from "./guide.module.css";

/**
 * Reading progress drawn as the route line: a dotted track under the header that fills with a
 * teal line, and a dot that advances as you read the article (`#guia-articulo`). It writes a CSS
 * variable (`--read`, 0 to 1) directly instead of re-rendering on every scroll, and it is
 * decorative: the reading position is already conveyed by the page itself, so it is `aria-hidden`.
 */
export function ReadingProgress({ targetId = "guia-articulo" }: { targetId?: string }) {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    return guideScrollCoordinator.registerProgress(el, targetId);
  }, [targetId]);

  return (
    <div ref={bar} className={styles.progress} aria-hidden="true" data-reading-progress>
      <span className={styles.progressTrack} />
      <span className={styles.progressDrawn} />
      <span className={styles.progressDot} />
    </div>
  );
}
