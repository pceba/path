import styles from "./art.module.css";

/**
 * Small illustrations for `EmptyState` (pass as its `illustration`): the same language as the
 * covers, drawn with steps, lines and a grid. Greys and the accent come from tokens, ink from
 * `currentColor`. Decorative: `aria-hidden`, the title and text carry the meaning.
 */
export type EmptyArtKind = "postings" | "tracker" | "saved" | "dates";
export const EMPTY_ART_KINDS: readonly EmptyArtKind[] = ["postings", "tracker", "saved", "dates"];

const S = {
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  fill: "none",
} as const;

/** Three listing rows, empty and stepping in; the first has the lit marker. */
function Postings() {
  return (
    <>
      <path d="M12 86H148" className={styles.rule} {...S} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect
            x={20 + i * 8}
            y={12 + i * 24}
            width={120 - i * 8}
            height={18}
            rx={4}
            className={styles.rule}
            strokeDasharray="3 4"
            {...S}
          />
          <path d={`M${44 + i * 8} ${21 + i * 24}H${92 + i * 8}`} className={styles.rule} {...S} />
        </g>
      ))}
      <circle cx={31} cy={21} r={4} className={styles.accentFill} />
    </>
  );
}

/** Three empty columns, the first with a dashed slot waiting for a card. */
function Tracker() {
  return (
    <>
      <rect x={14} y={10} width={40} height={72} rx={5} className={styles.line} {...S} />
      <rect x={60} y={10} width={40} height={52} rx={5} className={styles.rule} {...S} />
      <rect x={106} y={10} width={40} height={62} rx={5} className={styles.rule} {...S} />
      <rect
        x={20}
        y={18}
        width={28}
        height={18}
        rx={3}
        className={styles.accent}
        strokeDasharray="3 3"
        {...S}
      />
      <path d="M34 23v8M30 27h8" className={styles.accent} {...S} />
    </>
  );
}

/** A bookmark standing on a step, with empty lines beside it. */
function Saved() {
  return (
    <>
      <path d="M30 84H130" className={styles.rule} {...S} />
      <path
        d="M62 12h36a2 2 0 0 1 2 2v54l-20-13-20 13V14a2 2 0 0 1 2-2z"
        className={styles.line}
        {...S}
      />
      <path d="M80 26v14M73 33h14" className={styles.accent} {...S} />
      <path d="M16 34h28M116 34h28M16 48h18M126 48h18" className={styles.rule} {...S} />
    </>
  );
}

/** A month grid with no dates yet; one dashed cell where the first will land. */
function Dates() {
  const cells: React.JSX.Element[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 5; c++) {
      const x = 32 + c * 24;
      const y = 40 + r * 16;
      cells.push(
        r === 0 && c === 3 ? (
          <rect
            key={`${r}${c}`}
            x={x - 8}
            y={y - 7}
            width={16}
            height={14}
            rx={3}
            className={styles.accent}
            strokeDasharray="3 3"
            {...S}
          />
        ) : (
          <circle
            key={`${r}${c}`}
            cx={x}
            cy={y}
            r={1.6}
            className={styles.line}
            fill="currentColor"
          />
        ),
      );
    }
  }
  return (
    <>
      <rect x={14} y={10} width={132} height={78} rx={6} className={styles.line} {...S} />
      <path d="M14 26H146M44 5v10M116 5v10" className={styles.rule} {...S} />
      {cells}
    </>
  );
}

const ART: Record<EmptyArtKind, () => React.JSX.Element> = {
  postings: Postings,
  tracker: Tracker,
  saved: Saved,
  dates: Dates,
};

export function EmptyArt({ kind, className }: { kind: EmptyArtKind; className?: string }) {
  const Art = ART[kind];
  return (
    <svg
      viewBox="0 0 160 96"
      aria-hidden="true"
      focusable="false"
      data-empty-art={kind}
      className={[styles.empty, className].filter(Boolean).join(" ")}
    >
      <Art />
    </svg>
  );
}
