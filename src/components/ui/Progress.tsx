import styles from "./progress.module.css";

/**
 * Progress toward a known total (steps done, profile completeness). `variant="bar"` is a thin
 * track; `ring` is a circle with the percentage inside. Always pass `label`: it is the accessible
 * name (`role="progressbar"`). For unknown durations use `Skeleton`.
 */
export function Progress({
  value,
  max = 100,
  label,
  variant = "bar",
  showValue = false,
}: {
  value: number;
  max?: number;
  label: string;
  variant?: "bar" | "ring";
  /** Bar: print "value / max" after the track. Ring always shows the percentage. */
  showValue?: boolean;
}) {
  const ratio = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;
  const pct = Math.round(ratio * 100);
  const aria = {
    role: "progressbar" as const,
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": max,
    "aria-valuenow": Math.min(Math.max(value, 0), max),
  };

  if (variant === "ring") {
    const r = 18;
    const c = 2 * Math.PI * r;
    return (
      <span className={styles.ring} {...aria}>
        <svg viewBox="0 0 44 44" aria-hidden="true">
          <circle className={styles.ringTrack} cx="22" cy="22" r={r} />
          <circle
            className={styles.ringFill}
            cx="22"
            cy="22"
            r={r}
            strokeDasharray={c}
            strokeDashoffset={c * (1 - ratio)}
          />
        </svg>
        <span className={styles.ringText} aria-hidden="true">
          {pct}%
        </span>
      </span>
    );
  }
  return (
    <span className={styles.barWrap}>
      <span className={styles.track} {...aria}>
        <span className={styles.fill} style={{ inlineSize: `${pct}%` }} />
      </span>
      {showValue ? (
        <span className={styles.value} aria-hidden="true">
          {value} / {max}
        </span>
      ) : null}
    </span>
  );
}
