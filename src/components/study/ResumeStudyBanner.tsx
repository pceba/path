"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { StudySnapshot } from "@/lib/study/aggregate";
import { subscribeStudyStorage } from "@/lib/study/activity";
import { getStoredStudyFingerprint, hasAnyStoredStudyKey } from "@/lib/study/entry-progress";
import styles from "./resume-banner.module.css";

const EMPTY_SNAPSHOT = "";

function getResumeSnapshot(): string {
  if (!hasAnyStoredStudyKey()) return EMPTY_SNAPSHOT;
  return getStoredStudyFingerprint();
}

const getServerSnapshot = () => EMPTY_SNAPSHOT;

/**
 * Subtle returning-learner banner rendered on entry pages.
 * Returns `null` during SSR and whenever no local progress exists, so first-time visitors see
 * zero empty noise, zero CLS, and zero study aggregator bundle downloads on initial hydration.
 */
export function ResumeStudyBanner({ className }: { className?: string }) {
  const fingerprint = useSyncExternalStore(
    subscribeStudyStorage,
    getResumeSnapshot,
    getServerSnapshot,
  );

  const [loaded, setLoaded] = useState<{
    fingerprint: string;
    snapshot: StudySnapshot;
  } | null>(null);

  useEffect(() => {
    if (!fingerprint) return;
    let cancelled = false;
    void import("@/lib/study/aggregate")
      .then(({ aggregateStudyState }) => {
        if (cancelled) return;
        setLoaded({ fingerprint, snapshot: aggregateStudyState() });
      })
      .catch(() => {
        // Ignore transient chunk load errors; keep entry page usable.
      });
    return () => {
      cancelled = true;
    };
  }, [fingerprint]);

  if (!fingerprint || !loaded) {
    return null;
  }

  const snapshot = loaded.snapshot;
  if (!snapshot.hasAnyProgress || !snapshot.resumeTarget) {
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
