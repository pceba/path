import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./card.module.css";

export type CardVariant = "default" | "link" | "stat" | "tool" | "posting" | "resource";

/**
 * One card for every list of things. `variant` picks the shape:
 * - `default`: title, body, footer. Pass `href` and the whole card is one link.
 * - `link`: a destination (industry, guide): whole card is the link, with an arrow.
 * - `stat`: a big `value` above the title (counts, key figures).
 * - `tool`: an `icon` beside the title, for the product's tools.
 * - `posting`: compact job row: `eyebrow` company, title, `meta` line (place, date).
 * - `resource`: library entry: `eyebrow` type, `action` slot (save), title, note, `meta` line.
 * Do not nest cards, and do not use a card for a form (use `Panel`).
 */
export function Card({
  title,
  variant = "default",
  eyebrow,
  href,
  linkedTitle = false,
  muted = false,
  headingLevel = "h3",
  value,
  icon,
  action,
  meta,
  children,
  footer,
}: {
  title: ReactNode;
  variant?: CardVariant;
  eyebrow?: ReactNode;
  /** When set, the whole card is one link (via the title). */
  href?: string;
  /** The title already holds its own link (external, new tab): style the card as clickable. */
  linkedTitle?: boolean;
  muted?: boolean;
  headingLevel?: "h2" | "h3" | "h4";
  /** `stat` variant: the big figure. */
  value?: ReactNode;
  /** `tool` variant: decorative icon, shown before the title. */
  icon?: ReactNode;
  /** Top-right slot (a save button, a status tag). Interactive children stay clickable. */
  action?: ReactNode;
  /** Mono secondary line under the body (place, date, publisher). */
  meta?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const Heading = headingLevel;
  const linked = Boolean(href) || linkedTitle;
  const cls = [styles.card, styles[variant], linked && styles.interactive, muted && styles.muted]
    .filter(Boolean)
    .join(" ");
  const hasTop = Boolean(eyebrow || action);
  return (
    <article className={cls}>
      {hasTop ? (
        <div className={styles.top}>
          {eyebrow ? <span className={styles.eyebrow}>{eyebrow}</span> : <span />}
          {action ? <span className={styles.action}>{action}</span> : null}
        </div>
      ) : null}
      {variant === "stat" && value !== undefined ? <p className={styles.value}>{value}</p> : null}
      <div className={styles.heading}>
        {icon ? (
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <Heading className={styles.title}>
          {href ? <Link href={href}>{title}</Link> : title}
        </Heading>
      </div>
      {children ? <div className={styles.body}>{children}</div> : null}
      {meta ? <p className={styles.meta}>{meta}</p> : null}
      {footer}
    </article>
  );
}
