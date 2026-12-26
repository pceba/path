"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { getReadSnapshot, splitReadSnapshot, subscribeGuideProgress } from "@/lib/guide/progress";
import styles from "./guide.module.css";

export type GuideIndexItem = {
  href: string;
  title: string;
  summary: string;
  /** Estimated reading time in minutes (rendered as "4 min"). */
  minutes?: number;
  /** Chapter slug, paired with `industrySlug` to show local read state. */
  chapterSlug?: string;
};

const noopSubscribe = () => () => {};
const emptySnapshot = () => "";

/**
 * Editorial index of a guide: one hairline row per page, a Newsreader title, its one-line summary,
 * optional reading time and local read state, and an arrow. Numbered rows are an ordered list
 * (with optional `startNumber` so phases continue numbering cleanly); the others are a plain list.
 * One tab stop per row.
 */
export function GuideIndex({
  items,
  numbered = false,
  startNumber = 1,
  industrySlug,
}: {
  items: GuideIndexItem[];
  numbered?: boolean;
  startNumber?: number;
  industrySlug?: string;
}) {
  const snapshot = useSyncExternalStore(
    industrySlug ? subscribeGuideProgress : noopSubscribe,
    () => (industrySlug ? getReadSnapshot(industrySlug) : ""),
    emptySnapshot,
  );
  const readSet = useMemo(() => new Set(splitReadSnapshot(snapshot)), [snapshot]);

  const List = numbered ? "ol" : "ul";
  return (
    <List className={styles.index} start={numbered && startNumber > 1 ? startNumber : undefined}>
      {items.map((item, i) => {
        const isRead = Boolean(item.chapterSlug && readSet.has(item.chapterSlug));
        const hasMeta = item.minutes != null || isRead;
        return (
          <li key={item.href} className={styles.row}>
            <Link
              href={item.href}
              className={styles.rowLink}
              data-numbered={numbered || undefined}
              data-read={isRead || undefined}
            >
              {numbered ? (
                <span className={styles.rowN} aria-hidden="true">
                  {String(startNumber + i).padStart(2, "0")}
                </span>
              ) : null}
              <span className={styles.rowTitle}>{item.title}</span>
              <span className={styles.rowText}>{item.summary}</span>
              {hasMeta ? (
                <span className={styles.rowMeta}>
                  {isRead ? (
                    <span className={styles.rowRead}>
                      <svg
                        className={styles.rowReadIcon}
                        viewBox="0 0 16 16"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M3.5 8.5 6.5 11.5 12.5 4.5"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      Leído
                    </span>
                  ) : null}
                  {item.minutes != null ? (
                    <span className={styles.rowTime}>{item.minutes} min</span>
                  ) : null}
                </span>
              ) : null}
              <span className={styles.rowArrow} aria-hidden="true">
                →
              </span>
            </Link>
          </li>
        );
      })}
    </List>
  );
}
