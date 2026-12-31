"use client";

import { useEffect, type RefObject } from "react";

const TOP_STICKY_VAR = "--top-sticky-h";

/**
 * Active top sticky elements keyed by a unique symbol per hook registration so concurrent bars,
 * route transitions, or modal overlays cannot clobber each other's root CSS custom property.
 */
const registry = new Map<symbol, number>();

function syncTopStickyInset(): void {
  if (typeof document === "undefined") return;
  let total = 0;
  for (const height of registry.values()) {
    if (height > 0) total += height;
  }
  const root = document.documentElement;
  if (total > 0) {
    root.style.setProperty(TOP_STICKY_VAR, `${total}px`);
  } else {
    root.style.removeProperty(TOP_STICKY_VAR);
  }
}

/**
 * Observes a secondary top sticky element (such as `MobileGuideBar` or `CompareView`'s sticky
 * `<thead>`) and publishes the combined live height of all visible registrants to `--top-sticky-h`
 * on `document.documentElement`.
 *
 * Root `:root` uses `--top-sticky-h` in `scroll-padding-block-start` (WCAG 2.2 C43) so keyboard
 * focus and anchor jumps always land below both the site header and any active secondary sticky
 * header. Elements hidden via `display: none` report `offsetHeight === 0` and contribute nothing.
 */
export function useTopStickyInset(ref: RefObject<HTMLElement | null>, active = true): void {
  useEffect(() => {
    if (!active) return;
    const el = ref.current;
    if (!el) return;

    const key = Symbol("top-sticky-inset");
    const publish = () => {
      const height = el.offsetHeight;
      if (Number.isFinite(height) && height > 0) {
        registry.set(key, height);
      } else {
        registry.delete(key);
      }
      syncTopStickyInset();
    };

    publish();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(publish) : null;
    ro?.observe(el);

    const hasWindow = typeof window !== "undefined";
    if (hasWindow) {
      window.addEventListener("resize", publish);
    }

    return () => {
      ro?.disconnect();
      if (hasWindow) {
        window.removeEventListener("resize", publish);
      }
      registry.delete(key);
      syncTopStickyInset();
    };
  }, [ref, active]);
}
