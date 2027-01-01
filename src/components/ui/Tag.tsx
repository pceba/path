import type { ReactNode } from "react";
import styles from "./tag.module.css";

export type TagTone = "neutral" | "accent" | "success" | "warning" | "danger" | "muted" | "support";

/**
 * Small label. `tone` is the meaning (status: success, warning, danger; kind: accent, neutral,
 * support; muted for "coming soon"). `variant` is the shape:
 * - `outline` (default): bordered pill, sans.
 * - `mono`: uppercase mono caps for kinds and levels (`GUÍA`, `JUNIOR`, `PRONTO`).
 * - `solid`: filled, for "Nueva" and counts that must stand out. Use once per card.
 * Pass `wrap` when long content (such as missing CV keywords) must wrap on narrow screens.
 * Not clickable: use `Chip` for filters and `Button` for actions.
 */
export function Tag({
  tone = "neutral",
  variant = "outline",
  wrap = false,
  children,
}: {
  tone?: TagTone;
  variant?: "outline" | "mono" | "solid";
  wrap?: boolean;
  children: ReactNode;
}) {
  const cls = [
    styles.tag,
    tone === "neutral" ? "" : styles[tone],
    variant === "outline" ? "" : styles[variant],
    wrap ? styles.wrap : "",
  ]
    .filter(Boolean)
    .join(" ");
  return <span className={cls}>{children}</span>;
}
