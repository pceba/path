import type { CSSProperties, ReactNode } from "react";
import styles from "./backdrop.module.css";

/**
 * Tiles of dashed route lines for the page background. A tile is drawn once and repeats down the
 * whole page (CSS mask, painted with the route ink token), so the lines run the full length of
 * the home however tall it gets, with no layout cost. Every line leaves the bottom edge exactly
 * where it entered the top one, with a vertical tangent, so the tiles join without a visible seam.
 * The lines cross each other; the dashes are 2 long with 12 between them.
 */
type Tile = { width: number; height: number; lines: string[] };

const WIDE: Tile = {
  width: 1440,
  height: 2000,
  lines: [
    "M150 0C150 220 420 330 640 520S1080 760 1190 1080S1130 1480 800 1640S150 1800 150 2000",
    "M960 0C960 200 700 260 600 460S380 780 520 1040S980 1320 1180 1500S960 1860 960 2000",
    "M1320 0C1320 240 1000 330 880 640S520 1000 300 1100S100 1300 240 1560S1320 1840 1320 2000",
    "M560 0C560 160 940 230 1100 380S1360 700 1220 940S700 1100 420 1300S300 1700 560 1860S560 1960 560 2000",
    "M40 0C40 300 360 500 300 820S100 1080 380 1380S980 1560 1040 1800S40 1860 40 2000",
  ],
};

const NARROW: Tile = {
  width: 480,
  height: 1400,
  lines: [
    "M60 0C60 160 300 220 340 420S120 640 200 880S440 1100 380 1260S60 1300 60 1400",
    "M400 0C400 180 180 260 120 460S300 760 340 920S120 1160 220 1280S400 1340 400 1400",
    "M240 0C240 120 420 200 380 360S80 520 100 740S360 900 300 1100S240 1300 240 1400",
  ],
};

/** The tile as a CSS `url()`, ready for `mask-image`. Strokes are black: only alpha is read. */
function tileUrl({ width, height, lines }: Tile): string {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}' width='${width}' ` +
    `height='${height}' fill='none' stroke='#000' stroke-width='2' stroke-linecap='round' ` +
    `stroke-dasharray='2 12'>${lines.map((d) => `<path d='${d}'/>`).join("")}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * A stop on one of the lines, wide screens only: a black dot whose halo breathes (still under
 * reduced motion). Coordinates are in tile space, so each sits exactly on a knot of its line.
 */
type Dot = { x: number; y: number; delay: number };
const DOTS: Dot[] = [{ x: 880, y: 640, delay: 0 }];

const VARS = {
  "--lines-wide": tileUrl(WIDE),
  "--lines-narrow": tileUrl(NARROW),
  "--tile-wide-w": `${WIDE.width}px`,
  "--tile-wide-h": `${WIDE.height}px`,
  "--tile-narrow-w": `${NARROW.width}px`,
  "--tile-narrow-h": `${NARROW.height}px`,
} as CSSProperties;

/**
 * The home background, one for the whole page: the paper wash and grain behind the hero, and the
 * dashed route lines that run from the hero down through every section to the closing band,
 * quietly behind the content (the route ink is a 22 % tint, and nothing here takes pointer
 * events). Decoration only: `aria-hidden`, gone in forced colours and under reduced transparency
 * (the ink token turns transparent). Wrap the whole page in it.
 */
export function HomeBackdrop({ children }: { children: ReactNode }) {
  return (
    <div className={styles.backdrop} style={VARS}>
      <div className={styles.wash} aria-hidden="true">
        <div className="texture-grain" />
      </div>
      <div className={styles.lines} aria-hidden="true" data-testid="home-lines" />
      <div className={styles.dots} aria-hidden="true">
        {DOTS.map((d) => (
          <span
            key={`${d.x}-${d.y}`}
            className={styles.dot}
            style={{ left: d.x, top: d.y, animationDelay: `${d.delay}s` }}
          />
        ))}
      </div>
      {children}
    </div>
  );
}

/**
 * A soft tonal band for one home section: the sunken tone with feathered top and bottom edges
 * and its own grain, full bleed. Text on it uses the usual tokens (every text pair is proved on
 * `--color-sunken` and `--color-bg`, the two ends of the fade). Its tone sits below the
 * backdrop's lines, so the lines still cross it.
 */
export function TonalBand({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`${styles.band} ${className ?? ""}`}>{children}</div>;
}
