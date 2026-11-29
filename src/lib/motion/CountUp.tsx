"use client";

import { useCountUp } from "./useCountUp";

/**
 * A figure that counts up once when it scrolls into view. Renders the final value on the server.
 * Not a live region: screen readers read the final text, never the intermediate frames.
 */
export function CountUp({ value }: { value: string }) {
  const { ref, text } = useCountUp<HTMLSpanElement>(value);
  return (
    <span ref={ref} aria-live="off">
      {text}
    </span>
  );
}
