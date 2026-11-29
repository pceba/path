import type { ReactNode } from "react";
import { CountUp } from "@/lib/motion/CountUp";
import styles from "./stat-bar.module.css";

export type StatBarItem = {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  /** Rendered as data-testid on the value, for e2e checks. */
  testId?: string;
};

/**
 * A compact row of key figures (counts, totals) as a description list, wrapping on phones.
 * For one big figure with its source use `Stat`; this is for 2 to 5 small ones in a line.
 */
export function StatBar({ items, label }: { items: StatBarItem[]; label?: string }) {
  return (
    <dl className={styles.bar} aria-label={label}>
      {items.map((item) => (
        <div key={item.label} className={styles.item}>
          <dt className={styles.label}>{item.label}</dt>
          <dd className={styles.value} data-testid={item.testId}>
            {typeof item.value === "string" || typeof item.value === "number" ? (
              <CountUp value={String(item.value)} />
            ) : (
              item.value
            )}
          </dd>
          {item.hint ? <dd className={styles.hint}>{item.hint}</dd> : null}
        </div>
      ))}
    </dl>
  );
}
