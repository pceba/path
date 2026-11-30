import type { ReactNode } from "react";
import styles from "./backdrop.module.css";

/**
 * The home background behind the hero: a paper wash and grain (the global `.texture-grain`) plus
 * the route line motif, drawn as inline SVG so its ink follows the theme. On a wide screen the
 * route runs under the lead and climbs behind the entry tiles; on a phone it passes under the
 * last tile. Decoration only: `aria-hidden`, no pointer events, gone in forced colours and under
 * reduced transparency.
 */
export function HomeBackdrop({ children }: { children: ReactNode }) {
  return (
    <div className={`${styles.backdrop} texture-grain`}>
      <svg
        className={`${styles.route} ${styles.wide}`}
        viewBox="0 0 1440 800"
        preserveAspectRatio="xMaxYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        <path
          className={styles.path}
          d="M-20 760C200 760 360 700 560 716S860 770 980 640S1100 360 1220 250S1330 130 1380 110"
        />
        <circle className={styles.stop} cx="560" cy="716" r="5" />
        <circle className={styles.stop} cx="980" cy="640" r="5" />
        <circle className={styles.goal} cx="1380" cy="110" r="8" />
      </svg>
      <svg
        className={`${styles.route} ${styles.narrow}`}
        viewBox="0 0 400 200"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        <path className={styles.path} d="M-10 160C80 160 120 116 200 124S320 176 380 96" />
        <circle className={styles.stop} cx="200" cy="124" r="4" />
        <circle className={styles.goal} cx="380" cy="96" r="6" />
      </svg>
      {children}
    </div>
  );
}

/**
 * A soft tonal band for one home section: the sunken tone with feathered top and bottom edges
 * and its own grain, full bleed. Text on it uses the usual tokens (every text pair is proved on
 * `--color-sunken` and `--color-bg`, the two ends of the fade).
 */
export function TonalBand({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`${styles.band} ${className ?? ""}`}>{children}</div>;
}
