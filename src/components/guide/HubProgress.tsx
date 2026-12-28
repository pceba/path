"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import hub from "@/components/industries/hub/hub.module.css";
import {
  countReadChapters,
  getReadSnapshot,
  nextUnreadChapter,
  resetIndustryProgress,
  splitReadSnapshot,
  subscribeGuideProgress,
} from "@/lib/guide/progress";

export type HubProgressChapter = {
  slug: string;
  title: string;
  href: string;
};

const SERVER_SNAPSHOT = "";

/**
 * Local-only study progress bar rendered on an industry hub. Reads `localStorage` via
 * `useSyncExternalStore` (with an empty server snapshot so SSR and hydration match with 0 CLS).
 */
export function HubProgress({
  industrySlug,
  chapters,
}: {
  industrySlug: string;
  chapters: readonly HubProgressChapter[];
}) {
  const snapshot = useSyncExternalStore(
    subscribeGuideProgress,
    () => getReadSnapshot(industrySlug),
    () => SERVER_SNAPSHOT,
  );
  const readSlugs = useMemo(() => splitReadSnapshot(snapshot), [snapshot]);
  const total = chapters.length;
  const readCount = useMemo(() => countReadChapters(chapters, readSlugs), [chapters, readSlugs]);
  const next = useMemo(() => nextUnreadChapter(chapters, readSlugs), [chapters, readSlugs]);
  const percent = total > 0 ? Math.round((readCount / total) * 100) : 0;
  const isComplete = total > 0 && readCount === total;

  return (
    <div className={hub.progressStrip} aria-label="Avance de lectura">
      <div className={hub.progressMain}>
        <div className={hub.progressHeader}>
          <span className={hub.progressCount}>
            {readCount === 0 ? `0 de ${total} capítulos leídos` : `${readCount} de ${total} leídos`}
          </span>
          {isComplete ? (
            <span className={hub.progressComplete}>
              <svg className={hub.progressCheck} viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M3.5 8.5 6.5 11.5 12.5 4.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Guía completada
            </span>
          ) : null}
        </div>
        <div
          className={hub.progressTrack}
          role="progressbar"
          aria-label="Progreso de lectura de la guía"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={readCount}
        >
          <div className={hub.progressFill} style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div className={hub.progressActions}>
        {readCount === 0 ? (
          <>
            <span className={hub.progressNote}>Tu avance se guarda solo en este navegador</span>
            <Link href={`/estudio?industria=${industrySlug}`} className={hub.progressContinue}>
              Plan de estudio <span aria-hidden="true">→</span>
            </Link>
          </>
        ) : (
          <>
            {next ? (
              <Link href={next.href} className={hub.progressContinue}>
                Seguir por «{next.title}» <span aria-hidden="true">→</span>
              </Link>
            ) : null}
            <Link href={`/estudio?industria=${industrySlug}`} className={hub.progressContinue}>
              Plan de estudio <span aria-hidden="true">→</span>
            </Link>
            <button
              type="button"
              className={hub.progressReset}
              onClick={() => resetIndustryProgress(industrySlug)}
            >
              Reiniciar progreso
            </button>
          </>
        )}
      </div>
    </div>
  );
}
