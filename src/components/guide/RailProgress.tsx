"use client";

import { memo, useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";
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
const NOOP_UNSUBSCRIBE = () => {};

function getServerEmptySnapshot(): string {
  return EMPTY_SERVER_SNAPSHOT;
}

function subscribeNoop(): () => void {
  return NOOP_UNSUBSCRIBE;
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
 * inside `SectionNav` and `MobileGuideBar`. Visual glyphs stay `aria-hidden="true"` while
 * a sibling `.sr-only` span exposes concise Spanish state text to assistive technology.
 */
export const RailChapterStatus = memo(function RailChapterStatus({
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
    showBookmark ? subscribeStudyNotes : subscribeNoop,
    () => (showBookmark ? getBookmarkedKeysSnapshot(`${industrySlug}/`) : EMPTY_SERVER_SNAPSHOT),
    getServerEmptySnapshot,
  );

  const isRead = splitReadSnapshot(readSnapshot).includes(chapterSlug);
  const isBookmarked = showBookmark && splitSnapshotKeys(bookmarkSnapshot).includes(chapterSlug);

  if (!isRead && !isBookmarked) return null;

  const statusText = [isBookmarked ? ", guardado" : "", isRead ? ", leído" : ""].join("");

  return (
    <>
      <span className={className} aria-hidden="true">
        {isBookmarked ? <span className={bookmarkClassName} title="Guardado" /> : null}
        {isRead ? <Icon name="check" size={14} title="Leído" className={checkClassName} /> : null}
      </span>
      <span className="sr-only">{statusText}</span>
    </>
  );
});
