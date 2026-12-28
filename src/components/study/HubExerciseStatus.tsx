"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { IndustrySlug } from "../../../content/catalog";
import { aggregateStudyState, getStudyStorageFingerprint } from "@/lib/study/aggregate";
import { isValidIndustrySlug, subscribeStudyStorage } from "@/lib/study/planner";
import styles from "./hub-exercise-status.module.css";

const SERVER_FINGERPRINT = "";

/**
 * Compact completion badge for industry hubs (Band 4) and `/preparacion/ejercicios` cards.
 * Returns `null` during SSR and whenever the industry simulator has not been completed locally.
 */
export function HubExerciseStatus({
  slug,
  compact = false,
}: {
  slug: IndustrySlug | string;
  compact?: boolean;
}) {
  const fingerprint = useSyncExternalStore(
    subscribeStudyStorage,
    () => getStudyStorageFingerprint(),
    () => SERVER_FINGERPRINT,
  );
  const mounted = fingerprint !== SERVER_FINGERPRINT;

  const completed = useMemo(() => {
    if (!mounted || !isValidIndustrySlug(slug)) return false;
    const snap = aggregateStudyState();
    return snap.byIndustry.some((item) => item.slug === slug && item.simulatorDone);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fingerprint invalidates when localStorage changes
  }, [mounted, fingerprint, slug]);

  if (!completed) {
    return null;
  }

  return (
    <span className={`${styles.badge} ${compact ? styles.compact : ""}`}>
      <svg className={styles.icon} viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M3.5 8.5 6.5 11.5 12.5 4.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Completado en este navegador
    </span>
  );
}
