"use client";

import Image, { type StaticImageData } from "next/image";
import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { getReadSnapshot, splitReadSnapshot, subscribeGuideProgress } from "@/lib/guide/progress";
import styles from "./guide-index.module.css";

export type GuideIndexItem = {
  href: string;
  title: string;
  summary: string;
  /** Estimated reading time in minutes (rendered as "4 min"). */
  minutes?: number;
  /** Chapter slug, paired with `industrySlug` to show local read state. */
  chapterSlug?: string;
  /** Decorative photo of the chapter; without one the card is text only. */
  photo?: StaticImageData;
};

const noopSubscribe = () => () => {};
const emptySnapshot = () => "";

/**
 * Chapters of a guide as cards: the photo the reader will meet at the top of the chapter, its
 * number, title, one line, reading time and local read state. Numbered cards are an ordered list
 * (with optional `startNumber` so phases continue cleanly). One tab stop per card.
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
    <List className={styles.grid} start={numbered && startNumber > 1 ? startNumber : undefined}>
      {items.map((item, i) => {
        const isRead = Boolean(item.chapterSlug && readSet.has(item.chapterSlug));
        return (
          <li key={item.href}>
            <Link href={item.href} className={styles.card} data-read={isRead || undefined}>
              {item.photo ? (
                <Image
                  src={item.photo}
                  alt=""
                  sizes="(min-width: 64rem) 20rem, (min-width: 40rem) 45vw, 7rem"
                  className={styles.photo}
                />
              ) : null}
              <span className={styles.text}>
                <span className={styles.title}>
                  {numbered ? (
                    <span className={styles.n} aria-hidden="true">
                      {startNumber + i}
                    </span>
                  ) : null}
                  {item.title}
                </span>
                <span className={styles.summary}>{item.summary}</span>
                <span className={styles.meta}>
                  {item.minutes != null ? (
                    <span className={styles.time}>
                      <Icon name="clock" size={14} />
                      {item.minutes} min
                    </span>
                  ) : null}
                  {isRead ? (
                    <span className={styles.read}>
                      <Icon name="check" size={14} />
                      Leído
                    </span>
                  ) : null}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </List>
  );
}
