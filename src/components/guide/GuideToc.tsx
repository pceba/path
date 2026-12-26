"use client";

import { useEffect, useState } from "react";
import type { TocItem } from "./headings";
import styles from "./guide.module.css";

/**
 * Minimum distance from the top of the viewport (sticky header plus margin) where a heading counts
 * as "current". If the root scroll-padding and a heading's scroll-margin push anchor targets lower,
 * the threshold adapts so clicking a TOC link always marks its target current.
 */
const MIN_OFFSET = 112;

/**
 * "En esta página": the page's `##` headings with scroll-spy.
 * - `rail`: sticky right-margin list (used on standalone preparation guides).
 * - `nested`: inline list tucked under the current chapter inside `SectionNav` on chapter pages.
 * - `compact`: collapsible row above the article on narrower viewports (works before JavaScript).
 * CSS displays only one at a time, so assistive tech sees a single navigation. The current heading
 * carries `aria-current="location"`.
 */
export function GuideToc({
  items,
  variant,
}: {
  items: TocItem[];
  variant: "rail" | "compact" | "nested";
}) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const heads = items
      .map((i) => document.getElementById(i.id))
      .filter((el): el is HTMLElement => el !== null);
    if (!heads.length) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const rootPad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      let current: string | null = null;
      for (const h of heads) {
        const margin = parseFloat(getComputedStyle(h).scrollMarginTop) || 0;
        const threshold = Math.max(MIN_OFFSET, rootPad + margin + 16);
        if (h.getBoundingClientRect().top <= threshold) current = h.id;
        else break;
      }
      // If the page reaches the bottom before the final heading can scroll past threshold
      // (for example on a short closing section), highlight the hash target or last visible heading.
      if (
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4
      ) {
        const hashId = window.location.hash.slice(1);
        const hashed = heads.find((h) => h.id === hashId);
        const last = heads[heads.length - 1];
        if (hashed && hashed.getBoundingClientRect().top < window.innerHeight) {
          current = hashed.id;
        } else if (last && last.getBoundingClientRect().top < window.innerHeight) {
          current = last.id;
        }
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("hashchange", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("hashchange", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [items]);

  if (items.length < 2) return null;

  const list = (
    <ol className={styles.tocList}>
      {items.map((i) => (
        <li key={i.id}>
          <a
            href={`#${i.id}`}
            className={styles.tocLink}
            aria-current={active === i.id ? "location" : undefined}
          >
            {i.title}
          </a>
        </li>
      ))}
    </ol>
  );

  if (variant === "rail") {
    return (
      <nav aria-label="En esta página" className={styles.tocRail}>
        <p className={styles.tocTitle}>En esta página</p>
        {list}
      </nav>
    );
  }
  if (variant === "nested") {
    return (
      <nav aria-label="En esta página" className={styles.tocNested}>
        {list}
      </nav>
    );
  }
  return (
    <nav aria-label="En esta página" className={styles.tocCompact}>
      <details>
        <summary>
          <span className={styles.tocSummary}>En esta página</span>
          <span className={styles.tocCount}>{items.length} apartados</span>
        </summary>
        {list}
      </details>
    </nav>
  );
}
