import type { ReactNode } from "react";
import styles from "./backdrop.module.css";

/** One extra route: a dashed path ending in a black dot whose halo breathes (staggered by `delay`). */
type Line = { d: string; x: number; y: number; delay: number };

/* Wide version (viewBox 1440 x 800): kept below and to the right of the headline. */
const WIDE_LINES: Line[] = [
  { d: "M-20 790C260 800 600 790 840 700S1150 520 1300 330", x: 1300, y: 330, delay: 0 },
  { d: "M200 810C520 790 800 800 1000 740S1300 690 1400 570", x: 1400, y: 570, delay: 1.1 },
  { d: "M700 820C880 710 1000 520 1060 380S1120 170 1180 90", x: 1180, y: 90, delay: 2.2 },
  { d: "M-20 650C150 660 300 710 420 710S700 650 860 650", x: 860, y: 650, delay: 3.3 },
  { d: "M620 830C800 810 1000 800 1250 750", x: 1250, y: 750, delay: 0.55 },
];

/* Phone version (viewBox 400 x 200), passing under the last entry tile. */
const NARROW_LINES: Line[] = [
  { d: "M-10 190C70 190 150 184 230 164S330 134 360 64", x: 360, y: 64, delay: 0 },
  { d: "M-10 124C40 124 80 154 140 164S250 144 300 154", x: 300, y: 154, delay: 1.4 },
  { d: "M60 204C140 194 240 204 330 188", x: 330, y: 188, delay: 2.8 },
  { d: "M-10 74C60 64 100 94 170 94", x: 170, y: 94, delay: 0.7 },
];

function ExtraLines({ lines, id, r }: { lines: Line[]; id: string; r: number }) {
  return (
    <>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" className={styles.haloStop} stopOpacity="0.4" />
          <stop offset="1" className={styles.haloStop} stopOpacity="0" />
        </radialGradient>
      </defs>
      {lines.map((l) => (
        <g key={l.d}>
          <path className={styles.path} d={l.d} />
          <circle
            className={styles.halo}
            cx={l.x}
            cy={l.y}
            r={r * 4}
            fill={`url(#${id})`}
            style={{ animationDelay: `${l.delay}s` }}
          />
          <circle className={styles.dot} cx={l.x} cy={l.y} r={r} />
        </g>
      ))}
    </>
  );
}

/**
 * The home background behind the hero: a paper wash and grain (the global `.texture-grain`) plus
 * the route line motif, drawn as inline SVG. On a wide screen the route runs under the lead and
 * climbs behind the entry tiles; on a phone it passes under the last tile. Behind it run a few
 * more dashed lines, each ending in a black dot with a soft halo that breathes (no halo under
 * reduced motion). Decoration only: `aria-hidden`, no pointer events, gone in forced colours and
 * under reduced transparency.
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
        <ExtraLines lines={WIDE_LINES} id="halo-wide" r={5} />
        <path
          className={styles.path}
          d="M-20 760C200 760 360 700 560 716S860 770 980 640S1100 360 1220 250S1330 130 1380 110"
        />
        <circle className={styles.stop} cx="560" cy="716" r="5" />
        <circle className={styles.stop} cx="980" cy="640" r="5" />
        <circle className={styles.dot} cx="1380" cy="110" r="8" />
      </svg>
      <svg
        className={`${styles.route} ${styles.narrow}`}
        viewBox="0 0 400 200"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        <ExtraLines lines={NARROW_LINES} id="halo-narrow" r={3.5} />
        <path className={styles.path} d="M-10 160C80 160 120 116 200 124S320 176 380 96" />
        <circle className={styles.stop} cx="200" cy="124" r="4" />
        <circle className={styles.dot} cx="380" cy="96" r="6" />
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
