import type { ReactNode } from "react";
import styles from "./steps.module.css";

/**
 * An editorial numbered sequence for the tools: a large Newsreader numeral on the dashed route
 * rail, the step title and a one-line promise on the left, the working content on the right.
 * Under 56 rem everything stacks. It replaces a pile of boxed panels; the content inside keeps
 * using the ui primitives untouched.
 */
export function Steps({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <ol className={styles.steps} aria-label={label}>
      {children}
    </ol>
  );
}

export function Step({
  n,
  title,
  titleId,
  note,
  size = "split",
  children,
}: {
  n: number;
  /** The h2. Plain words: the numeral is decoration, not part of the name. */
  title: ReactNode;
  titleId?: string;
  /** One quiet line under the title (what this step is for, or a promise). */
  note?: ReactNode;
  /** `split`: head left, content right (wide pages). `stack`: head above content (a narrow column). */
  size?: "split" | "stack";
  children: ReactNode;
}) {
  return (
    <li className={`${styles.step} ${size === "stack" ? styles.stack : ""}`}>
      <span className={styles.num} aria-hidden="true">
        {n}
      </span>
      <div className={styles.head}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {note ? <p className={styles.note}>{note}</p> : null}
      </div>
      <div className={styles.body}>{children}</div>
    </li>
  );
}
