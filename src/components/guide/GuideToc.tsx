"use client";

import type { TocItem } from "./headings";
import { useHeadingScrollSpy } from "./useHeadingScrollSpy";
import styles from "./guide.module.css";

/**
 * "En esta página": the page's `##` headings with scroll-spy.
 * - `rail`: sticky right-margin list (used on standalone preparation guides).
 * - `nested`: inline list tucked under the current chapter inside `SectionNav` on chapter pages.
 * - `compact`: collapsible row above the article on narrower viewports (works before JavaScript).
 * CSS displays only one at a time, so assistive tech sees a single navigation. The current heading
 * carries `aria-current="location"`.
 */
export function GuideToc({
  items,
  variant,
}: {
  items: TocItem[];
  variant: "rail" | "compact" | "nested";
}) {
  const { active } = useHeadingScrollSpy(items);

  if (items.length < 2) return null;

  const list = (
    <ol className={styles.tocList}>
      {items.map((i) => (
        <li key={i.id}>
          <a
            href={`#${i.id}`}
            className={styles.tocLink}
            aria-current={active === i.id ? "location" : undefined}
          >
            {i.title}
          </a>
        </li>
      ))}
    </ol>
  );

  if (variant === "rail") {
    return (
      <nav aria-label="En esta página" className={styles.tocRail}>
        <p className={styles.tocTitle}>En esta página</p>
        {list}
      </nav>
    );
  }
  if (variant === "nested") {
    return (
      <nav aria-label="En esta página" className={styles.tocNested}>
        {list}
      </nav>
    );
  }
  return (
    <nav aria-label="En esta página" className={styles.tocCompact}>
      <details>
        <summary>
          <span className={styles.tocSummary}>En esta página</span>
          <span className={styles.tocCount}>{items.length} apartados</span>
        </summary>
        {list}
      </details>
    </nav>
  );
}
