"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { IndustrySlug } from "../../../content/catalog";
import { aggregateStudyState, getStudyStorageFingerprint } from "@/lib/study/aggregate";
import { isValidIndustrySlug, subscribeStudyStorage } from "@/lib/study/planner";
import styles from "./industry-progress-badge.module.css";

const SERVER_FINGERPRINT = "";

/**
 * Tiny inline local-progress pill for industry cards on `/industrias`.
 * Returns `null` during SSR and when no chapters or simulator have been completed yet.
 */
export function IndustryProgressBadge({ slug }: { slug: IndustrySlug | string }) {
  const fingerprint = useSyncExternalStore(
    subscribeStudyStorage,
    () => getStudyStorageFingerprint(),
    () => SERVER_FINGERPRINT,
  );
  const mounted = fingerprint !== SERVER_FINGERPRINT;

  const entry = useMemo(() => {
    if (!mounted || !isValidIndustrySlug(slug)) return null;
    const snap = aggregateStudyState();
    return snap.byIndustry.find((item) => item.slug === slug) ?? null;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fingerprint invalidates when localStorage changes
  }, [mounted, fingerprint, slug]);

  if (!entry || (entry.readCount === 0 && !entry.simulatorDone)) {
    return null;
  }

  return (
    <span className={styles.wrap} aria-label="Avance local en esta industria">
      {entry.readCount > 0 ? (
        <span className={styles.pill}>
          {entry.readCount}/{entry.totalCount} leídos
        </span>
      ) : null}
      {entry.simulatorDone ? <span className={styles.simPill}>Simulador hecho</span> : null}
    </span>
  );
}
