import type { CSSProperties } from "react";
import { RELIEF, type ReliefKind, type ReliefRun } from "./relief-data";
import styles from "./relief.module.css";

/**
 * The hero relief: a layered paper terrain in perspective with two summits, drawn from the
 * generated geometry in `relief-data.ts` (scripts/hero-relief/generate.mjs). Static server
 * markup: no client code, no runtime geometry. Colours come from the site tokens through
 * `relief.module.css`; each terrace only says how far up it is (`--tone`).
 *
 * Painting order is the data order: terraces from the lowest, and after each terrace the route
 * pieces that walk over it, so a higher terrace hides the route behind it.
 */

/** Height of a terrace as a share of the tallest one (0 at the foot, 1 at the top). */
const height = (level: number) => (level - 1) / (RELIEF.levels - 1);

/** From this height up, both summits turn to the palette green (Pablo, home visual pass 1). */
const PEAK_FROM = 0.7;

/**
 * Share of the terrace colour taken by its ink: stone below (ink, or a lighter tint of the
 * accent green on the second summit), the full accent green on the main summit.
 */
function tone(level: number, kind: ReliefKind): string {
  const f = height(level);
  if (f >= PEAK_FROM && kind !== "side")
    return `${(55 + 45 * ((f - PEAK_FROM) / (1 - PEAK_FROM))).toFixed(1)}%`;
  const pct = kind === "side" ? 34 + 56 * f ** 0.9 : 5 + 95 * f ** 1.7;
  return `${pct.toFixed(1)}%`;
}

/** Props of the group that carries a terrace's tone (the stylesheet turns it into its colours). */
function terrace(level: number, kind: ReliefKind) {
  // The second summit keeps its own, lighter green all the way up: the main one is the darkest.
  const peak = height(level) >= PEAK_FROM && kind !== "side";
  return {
    className: styles.terrace,
    "data-kind": peak ? "peak" : kind === "side" ? "side" : "stone",
    style: { "--tone": tone(level, kind) } as CSSProperties,
  };
}

/** One piece of a route: a light casing with the dots on it. The offset keeps the dots even. */
function Route({ run }: { run: ReliefRun }) {
  return (
    <g className={styles.route} data-route={run.route}>
      <use href={`#${run.id}`} className={styles.casing} />
      <use href={`#${run.id}`} className={styles.dashes} style={{ strokeDashoffset: run.offset }} />
    </g>
  );
}

const POLE = 30;
const FLAG_W = 17;
const FLAG_H = 12;

/** A small pennant planted at `x, y`: pole up, flag to the right. */
function Flag({ x, y, kind }: { x: number; y: number; kind: "offer" | "other" }) {
  return (
    <g className={styles.flag} data-kind={kind} transform={`translate(${x} ${y})`}>
      <path className={styles.pole} d={`M0 0V${-POLE}`} />
      <path
        className={styles.pennant}
        d={`M0 ${-POLE}h${FLAG_W}l${-FLAG_W * 0.3} ${FLAG_H / 2}l${FLAG_W * 0.3} ${FLAG_H / 2}H0z`}
      />
    </g>
  );
}

export function ReliefArt({ titleId }: { titleId: string }) {
  const { width, height, layers, markers } = RELIEF;
  const descId = `${titleId}-desc`;
  return (
    <svg
      className={styles.relief}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-labelledby={titleId}
      aria-describedby={descId}
      focusable="false"
    >
      <title id={titleId}>Relieve en capas con dos cumbres</title>
      <desc id={descId}>
        Un terreno de papel en capas con dos cumbres verdes. Una ruta de puntos sube desde el pie
        hasta la cima principal, marcada con una bandera: la oferta. Otra ruta cruza el collado
        hasta la segunda cima: puedes pasar de una industria a otra.
      </desc>
      <defs>
        {layers.flatMap((layer) => [
          ...layer.loops.map((l) => <path key={l.id} id={l.id} d={l.d} />),
          ...layer.runs.map((r) => <path key={r.id} id={r.id} d={r.d} />),
        ])}
      </defs>

      {layers.map((layer) => (
        <g
          key={layer.level}
          className={styles.layer}
          style={{ "--k": layer.level } as CSSProperties}
        >
          {layer.loops.map((l) => (
            <g key={`w-${l.id}`} {...terrace(layer.level, l.kind)}>
              <use href={`#${l.id}`} className={styles.wall} y={l.lift} />
            </g>
          ))}
          {layer.runs
            .filter((r) => r.kind === "riser")
            .map((r) => (
              <Route key={r.id} run={r} />
            ))}
          {layer.loops.map((l) => (
            <g key={`t-${l.id}`} {...terrace(layer.level, l.kind)}>
              <use href={`#${l.id}`} className={styles.top} />
            </g>
          ))}
          {layer.runs
            .filter((r) => r.kind === "tread")
            .map((r) => (
              <Route key={r.id} run={r} />
            ))}
        </g>
      ))}

      <Flag x={markers.side.x} y={markers.side.y} kind="other" />
      <Flag x={markers.main.x} y={markers.main.y} kind="offer" />
      <circle className={styles.startRing} cx={markers.start.x} cy={markers.start.y} r="6.5" />
      <circle className={styles.start} cx={markers.start.x} cy={markers.start.y} r="3.6" />
    </svg>
  );
}
