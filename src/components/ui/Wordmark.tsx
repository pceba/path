import { SITE } from "@/lib/site";
import { PathSymbol } from "./PathSymbol";
import type { RoseVariant } from "./rose";
import styles from "./wordmark.module.css";

/**
 * Brand lockup: the compass rose plus the site name in Newsreader 500. The name comes from
 * SITE.name (capital P, as written), so renaming the project is a one-line change. On the ink
 * panel pass `variant="inverse"` (the text already follows `--color-text`).
 */
export function Wordmark({
  size = "md",
  variant = "default",
}: {
  size?: "md" | "lg";
  variant?: RoseVariant;
}) {
  return (
    <span className={`${styles.wordmark} ${size === "lg" ? styles.lg : ""}`}>
      <PathSymbol variant={variant} />
      <span className={styles.name}>{SITE.name}</span>
    </span>
  );
}
