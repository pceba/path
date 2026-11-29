"use client";

import { createElement, type ReactNode } from "react";
import { useReveal } from "@/lib/motion/useReveal";

export { useReveal };

type Tag = "div" | "li" | "section" | "article" | "p" | "figure" | "ul" | "ol";

/**
 * Wrapper that fades and lifts its children in once. `delay` (ms) offsets a single element;
 * `stagger` makes the direct children arrive one after another instead (up to 12, see motion.css).
 */
export function Reveal({
  as = "div",
  delay = 0,
  stagger = false,
  className,
  children,
}: {
  as?: Tag;
  delay?: number;
  stagger?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const ref = useReveal<HTMLElement>({ delay, stagger });
  return createElement(as, { ref, className }, children);
}
