import { Tag } from "@/components/ui/Tag";
import type { TimelineStep } from "@/components/ui/Timeline";
import styles from "./guide-visuals.module.css";

/**
 * Consulting-specific renderings of content that lives in content/industrias/consultoria.
 * They only change the presentation: titles, labels and citations come from the MDX as written.
 */

/** The career ladder: steps rise left to right on desktop and bottom to top on phones. */
export function CareerLadder({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className={styles.ladder} aria-label="Escalera de carrera">
      {steps.map((s, i) => (
        <li key={s.title} className={styles.rung} style={{ "--i": i } as React.CSSProperties}>
          <div className={styles.rungCard}>
            <p className={styles.rungLabel}>
              {s.label}
              {i === 0 ? (
                <Tag tone="accent" variant="solid">
                  Entras aquí
                </Tag>
              ) : null}
            </p>
            <h3 className={styles.rungTitle}>{s.title}</h3>
            {s.content ? <div className={styles.rungText}>{s.content}</div> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

const DAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];

/** An example week laid out on a Monday-to-Friday grid ("Martes-miércoles" spans two days). */
export function WeekPlan({ steps }: { steps: (TimelineStep & { label: string })[] }) {
  // First grid column of each step: 1 + the days spanned by the steps before it.
  const spans = steps.map((s) => s.label.split("-").length);
  const starts = spans.map((_, i) => 1 + spans.slice(0, i).reduce((a, b) => a + b, 0));
  return (
    <div className={styles.week}>
      <div className={styles.weekDays} aria-hidden="true">
        {DAYS.map((d) => (
          <span key={d}>{d.slice(0, 3)}</span>
        ))}
      </div>
      <ol className={styles.weekList}>
        {steps.map((s, i) => {
          const style = {
            "--day-col": `${starts[i]} / span ${spans[i]}`,
          } as React.CSSProperties;
          return (
            <li key={s.title} className={styles.day} style={style}>
              <p className={styles.dayLabel}>{s.label}</p>
              <h3 className={styles.dayTitle}>
                <span className={styles.dayN} aria-hidden="true">
                  {i + 1}
                </span>
                {s.title}
              </h3>
              {s.content ? <div className={styles.dayText}>{s.content}</div> : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
