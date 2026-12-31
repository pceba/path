import { useId, type ReactNode } from "react";
import { Tag } from "@/components/ui/Tag";
import styles from "./study-cards.module.css";

type StudyCardItem = {
  id?: string;
  title: string;
  badge?: string;
  content: ReactNode;
};

type StudyCardsProps = {
  items: StudyCardItem[];
  /** Heading level for card titles (defaults to h3 to sit under chapter h2 headings). */
  headingLevel?: "h3" | "h4";
  /** Column count on desktop (always stacks to 1 column on phones). Defaults to 2. */
  columns?: 1 | 2;
  /** Optional accessible label for the list of study cards. */
  label?: string;
};

/**
 * Open, always-visible, Ctrl+F-searchable editorial card grid for comparing categories,
 * firm types, or roles inside guide chapters without hiding study text behind accordions.
 */
export function StudyCards({ items, headingLevel = "h3", columns = 2, label }: StudyCardsProps) {
  const Heading = headingLevel;
  const cols = columns === 1 || items.length === 1 ? 1 : 2;
  return (
    <ul className={styles.grid} data-columns={cols} aria-label={label}>
      {items.map((item) => (
        <li key={item.id ?? item.title} id={item.id} className={styles.card}>
          <div className={styles.cardHead}>
            {item.badge ? (
              <Tag tone="neutral" variant="outline">
                {item.badge}
              </Tag>
            ) : null}
            <Heading className={styles.title}>{item.title}</Heading>
          </div>
          <div className={styles.content}>{item.content}</div>
        </li>
      ))}
    </ul>
  );
}

type ComparisonRow = {
  id?: string;
  /** Primary entity label (firm, programme, or phase), rendered as <th scope="row">. */
  label: ReactNode;
  /** Optional muted kicker/badge shown beside the row label. */
  badge?: string;
  /** Values for columns[1..n], matching the order of `columns`. */
  cells: ReactNode[];
};

type ComparisonTableProps = {
  /** Column headers; columns[0] labels the row-header column. */
  columns: string[];
  rows: ComparisonRow[];
  /** Short descriptive caption shown above the table and linked via aria-labelledby. */
  caption: string;
};

/**
 * Responsive comparison matrix: renders as a structured table on desktop and stacks cleanly
 * into labeled comparison blocks on narrow screens with zero horizontal overflow.
 */
export function ComparisonTable({ columns, rows, caption }: ComparisonTableProps) {
  const captionId = useId();
  const valueColumns = columns.slice(1);
  return (
    <figure className={styles.tableWrap}>
      <figcaption id={captionId} className={styles.caption}>
        {caption}
      </figcaption>
      <div className={styles.tableFrame}>
        <table className={styles.table} aria-labelledby={captionId}>
          <thead className={styles.thead}>
            <tr className={styles.headRow}>
              {columns.map((col) => (
                <th key={col} scope="col" className={styles.colHead}>
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className={styles.tbody}>
            {rows.map((row, rowIndex) => (
              <tr key={row.id ?? String(rowIndex)} id={row.id} className={styles.row}>
                <th scope="row" className={styles.rowHead}>
                  <span className={styles.rowHeadInner}>
                    <span>{row.label}</span>
                    {row.badge ? (
                      <Tag tone="neutral" variant="outline">
                        {row.badge}
                      </Tag>
                    ) : null}
                  </span>
                </th>
                {valueColumns.map((col, colIndex) => (
                  <td key={col} className={styles.cell} data-label={col}>
                    {row.cells[colIndex] ?? null}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
