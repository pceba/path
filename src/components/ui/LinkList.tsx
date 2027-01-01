import Link from "next/link";
import styles from "./link-list.module.css";

export type LinkListItem = {
  href: string;
  label: string;
  text?: string;
  /** Small label over the title, for example the name of the tool an answer leads to. */
  eyebrow?: string;
};

/**
 * A list of destinations as type: optional eyebrow, the name and one line saying what is there, no
 * icons and no boxes. The whole row is clickable, but only the title is the link's accessible name.
 * For "where to go from here" inside a block, a sheet or a page. `columns` sets the links side by
 * side while they fit.
 */
export function LinkList({
  items,
  current,
  columns = false,
  onNavigate,
}: {
  items: readonly LinkListItem[];
  /** The link of the page you are on. */
  current?: LinkListItem | null;
  columns?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <ul className={columns ? `${styles.list} ${styles.columns}` : styles.list}>
      {items.map((l) => (
        <li key={`${l.href}|${l.label}`} className={styles.item}>
          {l.eyebrow ? <span className={styles.eyebrow}>{l.eyebrow}</span> : null}
          <Link
            href={l.href}
            className={styles.link}
            aria-current={current === l ? "page" : undefined}
            onClick={onNavigate}
          >
            {l.label}
          </Link>
          {l.text ? <span className={styles.text}>{l.text}</span> : null}
        </li>
      ))}
    </ul>
  );
}
