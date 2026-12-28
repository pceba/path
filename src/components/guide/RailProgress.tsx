"use client";

import { useSyncExternalStore } from "react";
import {
  countReadChapters,
  getReadSnapshot,
  splitReadSnapshot,
  subscribeGuideProgress,
} from "@/lib/guide/progress";
import {
  getBookmarkedKeysSnapshot,
  splitSnapshotKeys,
  subscribeStudyNotes,
} from "@/lib/guide/study-store";

const EMPTY_SERVER_SNAPSHOT = "";

function getServerEmptySnapshot(): string {
  return EMPTY_SERVER_SNAPSHOT;
}

/**
 * Compact reading progress bar (`X/10 leídos`) rendered in the desktop `SectionNav` rail.
 * Deterministic SSR output (`0/N leídos`, 0% fill) prevents hydration mismatches and CLS.
 */
export function RailProgressBar({
  industrySlug,
  chapterSlugs,
  className,
  labelClassName,
  trackClassName,
  fillClassName,
}: {
  industrySlug: string;
  chapterSlugs: readonly string[];
  className?: string;
  labelClassName?: string;
  trackClassName?: string;
  fillClassName?: string;
}) {
  const readSnapshot = useSyncExternalStore(
    subscribeGuideProgress,
    () => getReadSnapshot(industrySlug),
    getServerEmptySnapshot,
  );
  const readSlugs = splitReadSnapshot(readSnapshot);
  const chapters = chapterSlugs.map((slug) => ({ slug }));
  const total = chapterSlugs.length;
  const readCount = countReadChapters(chapters, readSlugs);
  const ratio = total > 0 ? readCount / total : 0;

  return (
    <div className={className}>
      <p className={labelClassName}>
        {readCount}/{total} leídos
      </p>
      <div className={trackClassName} aria-hidden="true">
        <span className={fillClassName} style={{ transform: `scaleX(${ratio})` }} />
      </div>
    </div>
  );
}

/**
 * Inline status indicator (teal read checkmark + subtle bookmark dot) for chapter items
 * inside `SectionNav` and `MobileGuideBar`. Decorative (`aria-hidden="true"`) so chapter link
 * accessible names stay exact.
 */
export function RailChapterStatus({
  industrySlug,
  chapterSlug,
  showBookmark = true,
  className,
  checkClassName,
  bookmarkClassName,
}: {
  industrySlug: string;
  chapterSlug: string;
  showBookmark?: boolean;
  className?: string;
  checkClassName?: string;
  bookmarkClassName?: string;
}) {
  const readSnapshot = useSyncExternalStore(
    subscribeGuideProgress,
    () => getReadSnapshot(industrySlug),
    getServerEmptySnapshot,
  );
  const bookmarkSnapshot = useSyncExternalStore(
    subscribeStudyNotes,
    () => (showBookmark ? getBookmarkedKeysSnapshot(`${industrySlug}/`) : ""),
    getServerEmptySnapshot,
  );

  const isRead = splitReadSnapshot(readSnapshot).includes(chapterSlug);
  const isBookmarked = showBookmark && splitSnapshotKeys(bookmarkSnapshot).includes(chapterSlug);

  if (!isRead && !isBookmarked) return null;

  return (
    <span className={className} aria-hidden="true">
      {isBookmarked ? <span className={bookmarkClassName} title="Guardado" /> : null}
      {isRead ? (
        <svg viewBox="0 0 16 16" className={checkClassName}>
          <title>Leído</title>
          <path
            d="M3.2 8.4l3.1 3.1 6.5-6.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ) : null}
    </span>
  );
}
