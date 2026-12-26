"use client";

import { useEffect } from "react";
import { markChapterRead } from "@/lib/guide/progress";

/**
 * Silent client island mounted on chapter pages: records the visited chapter in localStorage
 * (`path:guide-read`) so the industry hub can display local study progress. Zero network traffic.
 */
export function ChapterReadMarker({
  industrySlug,
  chapterSlug,
}: {
  industrySlug: string;
  chapterSlug: string;
}) {
  useEffect(() => {
    markChapterRead(industrySlug, chapterSlug);
  }, [industrySlug, chapterSlug]);

  return null;
}
