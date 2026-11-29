"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./shell.module.css";

/**
 * Slot for the one primary action of a page (add an application, send an answer). Render it at
 * the end of the page content, outside `Page` (it brings its own gutters): it sticks to the
 * bottom of the viewport, just above the phone bottom bar (and the home indicator), and rides
 * down when that bar hides on scroll. From 768 px up it is a normal block that sticks at the
 * viewport edge, or with `phoneOnly` it is not there at all (the page already has the button).
 * Never put more than one on a page; pages with a state-dependent action use `PageActionSlot`.
 *
 * While it is on screen it publishes its height as `--sticky-h` on <html>, so toasts can sit
 * above it (see toast.module.css).
 */
export function StickyActions({
  children,
  label = "Acciones",
  phoneOnly = false,
}: {
  children: ReactNode;
  /** Accessible name of the group. */
  label?: string;
  /** Not rendered from 768 px up. */
  phoneOnly?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty("--sticky-h", `${el.offsetHeight}px`);
    publish();
    const ro = new ResizeObserver(publish);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--sticky-h");
    };
  }, []);

  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      data-sticky-actions=""
      className={`${styles.sticky} ${phoneOnly ? styles.phoneOnly : ""}`}
    >
      {children}
    </div>
  );
}
