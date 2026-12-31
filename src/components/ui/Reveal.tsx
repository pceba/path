"use client";

import { createElement, type ReactNode } from "react";
import { useReveal } from "@/lib/motion/useReveal";

type Tag = "div" | "li" | "section" | "article" | "p" | "figure" | "ul" | "ol";

/**
 * Wrapper that fades and lifts its children in once. `delay` (ms) offsets the element.
 */
export function Reveal({
  as = "div",
  delay = 0,
  className,
  children,
}: {
  as?: Tag;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  const ref = useReveal<HTMLElement>({ delay });
  return createElement(as, { ref, className }, children);
}
