"use client";

import { useSyncExternalStore } from "react";
import { Tag } from "@/components/ui/Tag";
import { subscribeStudyStorage } from "@/lib/study/activity";
import {
  EMPTY_ENTRY_PROGRESS,
  getEntryProgressSnapshot,
  getIndustryEntryProgress,
} from "@/lib/study/entry-progress";
import styles from "./industry-progress-badge.module.css";

const getClientSnapshot = () => getEntryProgressSnapshot();
const getServerSnapshot = () => EMPTY_ENTRY_PROGRESS;

/**
 * Tiny inline local-progress pill for industry cards on `/industrias`.
 * Returns `null` during SSR and when no chapters or simulator have been completed yet.
 */
export function IndustryProgressBadge({
  slug,
  totalCount = 10,
}: {
  slug: string;
  totalCount?: number;
}) {
  const snapshot = useSyncExternalStore(
    subscribeStudyStorage,
    getClientSnapshot,
    getServerSnapshot,
  );

  const { readCount, simulatorDone } = getIndustryEntryProgress(snapshot, slug);

  if (readCount === 0 && !simulatorDone) {
    return null;
  }

  return (
    <span className={styles.wrap} role="group" aria-label="Avance local en esta industria">
      {readCount > 0 ? (
        <Tag tone="accent" variant="outline">
          {readCount}/{totalCount} leídos
        </Tag>
      ) : null}
      {simulatorDone ? (
        <Tag tone="success" variant="outline">
          Simulador hecho
        </Tag>
      ) : null}
    </span>
  );
}
