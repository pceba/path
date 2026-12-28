"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { aggregateStudyState, getStudyStorageFingerprint } from "@/lib/study/aggregate";
import { subscribeStudyStorage } from "@/lib/study/planner";
import styles from "./resume-banner.module.css";

const SERVER_FINGERPRINT = "";

/**
 * Subtle returning-learner banner rendered on entry pages.
 * Returns `null` during SSR and whenever no local progress exists, so first-time visitors see
 * zero empty noise and zero CLS on initial hydration.
 */
export function ResumeStudyBanner({ className }: { className?: string }) {
  const fingerprint = useSyncExternalStore(
    subscribeStudyStorage,
    () => getStudyStorageFingerprint(),
    () => SERVER_FINGERPRINT,
  );
  const mounted = fingerprint !== SERVER_FINGERPRINT;

  const snapshot = useMemo(
    () => (mounted ? aggregateStudyState() : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fingerprint invalidates when localStorage changes
    [mounted, fingerprint],
  );

  if (!snapshot || !snapshot.hasAnyProgress || !snapshot.resumeTarget) {
    return null;
  }

  const target = snapshot.resumeTarget;
  const cls = className ? `${styles.banner} ${className}` : styles.banner;

  return (
    <aside className={cls} aria-label="Retoma tu estudio">
      <div className={styles.copy}>
        <p className={styles.eyebrow}>{target.eyebrow}</p>
        <p className={styles.title}>{target.title}</p>
        <p className={styles.subtitle}>{target.subtitle}</p>
      </div>
      <div className={styles.actions}>
        <Link href={target.href} className={styles.primary}>
          {target.label} <span aria-hidden="true">→</span>
        </Link>
        <Link href="/estudio" className={styles.secondary}>
          Abrir Mi estudio
        </Link>
      </div>
    </aside>
  );
}
