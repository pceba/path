import styles from "./route-art.module.css";

/**
 * Empty-state illustration in the home's language: the dashed route line with a few stops and one
 * lit dot where the first entry will land. Each `kind` adds one small detail of its page.
 * Decorative (`aria-hidden`): the title and text of the `EmptyState` carry the meaning.
 */
export type RouteArtKind = "tracker" | "postings" | "week" | "dates";

const ROUTE = "M6 74C46 74 62 36 108 38s68 32 100 8 22-26 26-30";

function Detail({ kind }: { kind: RouteArtKind }) {
  switch (kind) {
    case "postings":
      // Three listing rows under the line.
      return (
        <g className={styles.rule}>
          <path d="M30 88h58M96 88h36M140 88h50" />
        </g>
      );
    case "dates":
      // A month scale along the bottom edge.
      return (
        <g className={styles.rule}>
          <path d="M6 88h228" />
          {Array.from({ length: 12 }, (_, i) => (
            // x + 0.5 keeps the 1 px tick crisp; rounded so the path stays a valid number.
            <path key={i} d={`M${(6.5 + i * 20.7).toFixed(1)} 84v8`} />
          ))}
        </g>
      );
    case "week":
      // A tick on the first stop: one thing done.
      return <path d="M30 70l4 4 8-9" className={styles.accent} />;
    case "tracker":
      // A dashed slot waiting for a card above the first stop.
      return <rect x="17" y="34" width="38" height="22" rx="4" className={styles.slot} />;
  }
}

export function RouteArt({ kind, className }: { kind: RouteArtKind; className?: string }) {
  return (
    <svg
      viewBox="0 0 240 96"
      aria-hidden="true"
      focusable="false"
      data-route-art={kind}
      className={[styles.art, className].filter(Boolean).join(" ")}
    >
      <path d={ROUTE} className={styles.route} />
      <circle cx="36" cy="70" r="4.5" className={styles.stop} />
      <circle cx="108" cy="38" r="4.5" className={styles.stop} />
      <circle cx="208" cy="46" r="4.5" className={styles.stop} />
      <circle cx="234" cy="16" r="6.5" className={styles.lit} />
      <Detail kind={kind} />
    </svg>
  );
}
