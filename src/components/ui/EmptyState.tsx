import type { ElementType, ReactNode } from "react";
import styles from "./empty-state.module.css";

/**
 * "Nothing here yet" block: dashed box, optional icon, a title, one line of text and an action.
 * Say why it is empty and what to do next. Not for errors (use `Notice tone="alert"`).
 */
export function EmptyState({
  title,
  children,
  icon,
  illustration,
  action,
  headingLevel = "h3",
  compact = false,
  live = false,
}: {
  title: string;
  /** One or two short sentences. */
  children?: ReactNode;
  /** Decorative icon (aria-hidden). */
  icon?: ReactNode;
  /** Decorative illustration (an `EmptyArt`), shown above the title. Brings its own size. */
  illustration?: ReactNode;
  action?: ReactNode;
  headingLevel?: "h2" | "h3" | "h4" | "p";
  /** Tighter padding, for empty results inside a list. */
  compact?: boolean;
  /** Announce when the results go empty after a filter change. */
  live?: boolean;
}) {
  const Heading: ElementType = headingLevel;
  return (
    <div
      className={`${styles.empty} ${compact ? styles.compact : ""}`}
      role={live ? "status" : undefined}
    >
      {illustration}
      {icon ? (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <Heading className={styles.title}>{title}</Heading>
      {children ? <div className={styles.text}>{children}</div> : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}
