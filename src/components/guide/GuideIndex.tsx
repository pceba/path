import Link from "next/link";
import styles from "./guide.module.css";

export type GuideIndexItem = { href: string; title: string; summary: string };

/**
 * Editorial index of a guide: one hairline row per page, a Newsreader title, its one-line summary
 * and an arrow, like the entry list on the home. Numbered rows are an ordered list (the guide has
 * a reading order); the others are a plain list. Pure HTML, one tab stop per row.
 */
export function GuideIndex({
  items,
  numbered = false,
}: {
  items: GuideIndexItem[];
  numbered?: boolean;
}) {
  const List = numbered ? "ol" : "ul";
  return (
    <List className={styles.index}>
      {items.map((item, i) => (
        <li key={item.href} className={styles.row}>
          <Link href={item.href} className={styles.rowLink} data-numbered={numbered || undefined}>
            {numbered ? (
              <span className={styles.rowN} aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
            ) : null}
            <span className={styles.rowTitle}>{item.title}</span>
            <span className={styles.rowText}>{item.summary}</span>
            <span className={styles.rowArrow} aria-hidden="true">
              →
            </span>
          </Link>
        </li>
      ))}
    </List>
  );
}
