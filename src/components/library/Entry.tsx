import type { ReactNode } from "react";
import styles from "./library.module.css";

/**
 * One row of an editorial index (preparation guides, resources): a hairline rule, a Newsreader
 * title that is the whole row's link, a short note, and a save action that stays clickable.
 * The title is a real heading (`h2` unless the index sits under its own `h2`), so the page keeps
 * one heading per entry.
 */
export function LibraryEntry({
  eyebrow,
  title,
  action,
  meta,
  footer,
  headingLevel: Heading = "h2",
  children,
}: {
  eyebrow?: ReactNode;
  /** The link (or anchor) inside the heading. */
  title: ReactNode;
  action?: ReactNode;
  meta?: ReactNode;
  footer?: ReactNode;
  /** `h3` when the index is a section of a page that has its own `h2`s. */
  headingLevel?: "h2" | "h3";
  children?: ReactNode;
}) {
  return (
    <article className={styles.entry}>
      <div className={styles.entryMain}>
        {eyebrow ? <div className={styles.entryEyebrow}>{eyebrow}</div> : null}
        <Heading className={styles.entryTitle}>{title}</Heading>
        {children ? <p className={styles.entryText}>{children}</p> : null}
        {meta ? <p className={styles.entryMeta}>{meta}</p> : null}
        {footer}
      </div>
      {action ? <div className={styles.entryAction}>{action}</div> : null}
    </article>
  );
}
