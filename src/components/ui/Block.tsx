import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import styles from "./block.module.css";

/**
 * A titled section on its own surface: the unit every page is built from (docs/decisions.md, v9).
 * One idea per block, the title always in the same place, an optional icon that names the kind of
 * content and an optional `action` on the right. Blocks sit side by side in a `BlockGrid` or one
 * under another; never put a block inside a block.
 */
export function Block({
  title,
  icon,
  action,
  note,
  tone = "surface",
  headingLevel = "h2",
  id,
  children,
}: {
  title: ReactNode;
  icon?: IconName;
  action?: ReactNode;
  /** One quiet line under the title. */
  note?: ReactNode;
  /** `tint` marks Path's own advice, `plain` drops the surface for content that brings its own. */
  tone?: "surface" | "tint" | "plain";
  headingLevel?: "h2" | "h3";
  id?: string;
  children: ReactNode;
}) {
  const Heading = headingLevel;
  const headingId = id ? `${id}-titulo` : undefined;
  return (
    <section id={id} aria-labelledby={headingId} className={styles.block} data-tone={tone}>
      <header className={styles.head}>
        {icon ? (
          <span className={styles.icon}>
            <Icon name={icon} size={20} />
          </span>
        ) : null}
        <div className={styles.titles}>
          <Heading id={headingId} className={styles.title}>
            {title}
          </Heading>
          {note ? <p className={styles.note}>{note}</p> : null}
        </div>
        {action ? <div className={styles.action}>{action}</div> : null}
      </header>
      <div className={styles.body}>{children}</div>
    </section>
  );
}

/** Page body of blocks with an optional side column that stays in view on wide screens. */
export function BlockLayout({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className={aside ? styles.layout : undefined}>
      <div className={styles.stack}>{children}</div>
      {aside ? <aside className={styles.side}>{aside}</aside> : null}
    </div>
  );
}

export type KeyFact = { label: string; value: ReactNode; icon?: IconName; note?: ReactNode };

/**
 * The three or four figures to know first, each in its own cell. Renders nothing when empty.
 * `size="lg"` sets the values as large figures: use it once per page, for short values.
 */
export function KeyFacts({
  items,
  label,
  size = "md",
}: {
  items: readonly KeyFact[];
  label?: string;
  size?: "md" | "lg";
}) {
  if (items.length === 0) return null;
  return (
    <dl className={styles.facts} aria-label={label} data-count={items.length} data-size={size}>
      {items.map((f) => (
        <div key={f.label} className={styles.fact}>
          <dt className={styles.factLabel}>
            {f.icon ? <Icon name={f.icon} size={16} /> : null}
            {f.label}
          </dt>
          <dd className={styles.factValue}>{f.value}</dd>
          {f.note ? <dd className={styles.factNote}>{f.note}</dd> : null}
        </div>
      ))}
    </dl>
  );
}
