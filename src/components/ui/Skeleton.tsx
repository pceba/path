import type { CSSProperties } from "react";
import styles from "./skeleton.module.css";

/**
 * Loading placeholder. Decorative (`aria-hidden`): put the announcement on the wrapper
 * (`role="status"` plus a visually hidden "Cargando…") so screen readers hear it once.
 * The shimmer is off under `prefers-reduced-motion`; the block stays as a still placeholder.
 * Use `lines` for text, or `width`/`height` for a block (an image, a card).
 */
export function Skeleton({
  lines,
  width,
  height,
}: {
  /** Text mode: this many lines, the last one shorter. */
  lines?: number;
  width?: string;
  height?: string;
}) {
  if (lines) {
    return (
      <span className={styles.lines} aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <span
            key={i}
            className={styles.bone}
            style={{ inlineSize: i === lines - 1 && lines > 1 ? "60%" : "100%" }}
          />
        ))}
      </span>
    );
  }
  const style: CSSProperties = { inlineSize: width ?? "100%", blockSize: height ?? "4rem" };
  return <span className={`${styles.bone} ${styles.block}`} style={style} aria-hidden="true" />;
}
