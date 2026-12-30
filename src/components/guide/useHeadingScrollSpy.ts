"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { TocItem } from "./headings";

/**
 * Minimum distance from the top of the viewport (sticky header plus margin) where a heading counts
 * as "current". If the root scroll-padding, a heading's scroll-margin, or dynamic sticky chrome
 * pushes anchor targets lower, the threshold adapts so clicking a TOC link always marks its target
 * current.
 */
const MIN_OFFSET = 112;

export type HeadingScrollSpyOptions = {
  /**
   * Optional dynamic minimum offset (px from viewport top), evaluated on each scroll-spy update.
   */
  getMinOffset?: () => number;
};

/**
 * Tracks the active `##` heading for table-of-contents navigation using a rAF-throttled scroll,
 * resize, and hashchange listener.
 */
export function useHeadingScrollSpy(
  items: TocItem[],
  options?: HeadingScrollSpyOptions,
): {
  active: string | null;
  setActive: Dispatch<SetStateAction<string | null>>;
} {
  const [active, setActive] = useState<string | null>(null);
  const getMinOffsetRef = useRef(options?.getMinOffset);

  useEffect(() => {
    getMinOffsetRef.current = options?.getMinOffset;
  }, [options?.getMinOffset]);

  useEffect(() => {
    if (items.length < 2) return;
    const heads = items
      .map((i) => document.getElementById(i.id))
      .filter((el): el is HTMLElement => el !== null);
    if (!heads.length) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      const rootPad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const extraOffset = getMinOffsetRef.current?.() ?? 0;
      let current: string | null = null;
      for (const h of heads) {
        const margin = parseFloat(getComputedStyle(h).scrollMarginTop) || 0;
        const threshold = Math.max(MIN_OFFSET, rootPad + margin + 16, extraOffset);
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

  return { active, setActive };
}
