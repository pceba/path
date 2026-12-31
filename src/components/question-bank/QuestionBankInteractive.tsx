"use client";

import Link from "next/link";
import { useState, useSyncExternalStore, type MouseEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar, FilterGroup } from "@/components/ui/FilterBar";
import {
  countByQuestionStatus,
  getQuestionPracticeServerSnapshot,
  getQuestionPracticeSnapshot,
  getReadinessSummary,
  matchesQuestionStatus,
  QUESTION_STATUS_OPTIONS,
  subscribeQuestionPractice,
  type QuestionStatusFilter,
} from "@/lib/question-bank/rehearsal-store";
import { PrintButton } from "./PrintButton";
import styles from "./question-bank.module.css";

export type QuestionGroupSlot = {
  id: string;
  plural: string;
  items: { id: string; node: ReactNode }[];
};

const STATUS_EMPTY_COPY: Record<
  Exclude<QuestionStatusFilter, "todas">,
  { title: string; body: string }
> = {
  "sin-ensayar": {
    title: "Ya has ensayado todas estas preguntas",
    body: "Todas las preguntas de esta lista tienen ya una autoevaluación guardada en este navegador.",
  },
  "por-repasar": {
    title: "No tienes preguntas por repasar",
    body: "Aquí aparecerán las preguntas ensayadas con una media inferior a 3,5 sobre 5.",
  },
  ensayadas: {
    title: "Aún no has ensayado ninguna pregunta de esta lista",
    body: "Pulsa «Ensayar sin IA (2 min)» en cualquier pregunta y guarda tu autoevaluación para verla aquí.",
  },
  guardadas: {
    title: "No tienes preguntas guardadas en esta lista",
    body: "Pulsa «Guardar» en cualquier pregunta para marcarla y volver a ella más tarde.",
  },
};

/**
 * Client layer for local practice-status filters, live readiness summary, and status empty state.
 * Server-filtered Industria, Tipo, and search controls are passed as pre-rendered ReactNode slots
 * so URL-driven filtering keeps working without JavaScript and question data stays server-only.
 */
export function QuestionBankInteractive({
  searchForm,
  serverFilterGroups,
  serverActiveCount,
  industryLabel,
  baseHref,
  notice,
  serverEmptyState,
  groups,
  onClearServerFilters,
}: {
  searchForm: ReactNode;
  serverFilterGroups: ReactNode;
  serverActiveCount: number;
  industryLabel?: string;
  baseHref: string;
  notice?: ReactNode;
  serverEmptyState: ReactNode;
  groups: QuestionGroupSlot[];
  onClearServerFilters?: (e: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const [status, setStatus] = useState<QuestionStatusFilter>("todas");
  const practiceMap = useSyncExternalStore(
    subscribeQuestionPractice,
    getQuestionPracticeSnapshot,
    getQuestionPracticeServerSnapshot,
  );

  const allIds = groups.flatMap((g) => g.items.map((item) => item.id));
  const totalCount = allIds.length;
  const statusCounts = countByQuestionStatus(allIds, practiceMap);
  const readiness = getReadinessSummary(allIds, practiceMap);

  const visibleGroups =
    status === "todas"
      ? groups
      : groups
          .map((g) => ({
            ...g,
            items: g.items.filter((item) => matchesQuestionStatus(item.id, status, practiceMap)),
          }))
          .filter((g) => g.items.length > 0);

  const visibleCount = visibleGroups.reduce((sum, g) => sum + g.items.length, 0);
  const activeCount = serverActiveCount + (status !== "todas" ? 1 : 0);
  const activeStatusLabel = QUESTION_STATUS_OPTIONS.find((opt) => opt.id === status)?.label;

  return (
    <>
      <div className={`${styles.controls} ${styles.noPrint}`}>
        <FilterBar
          label="Filtros del banco"
          landmark="navigation"
          activeCount={activeCount}
          search={searchForm}
        >
          {serverFilterGroups}
          <FilterGroup label="Estado">
            {QUESTION_STATUS_OPTIONS.map((opt) => (
              <Chip
                key={opt.id}
                pressed={status === opt.id}
                count={statusCounts[opt.id]}
                onClick={() => setStatus(opt.id)}
              >
                {opt.label}
              </Chip>
            ))}
          </FilterGroup>
        </FilterBar>

        <div className={styles.summary}>
          <p className={styles.count} role="status">
            {visibleCount === 1 ? "1 pregunta" : `${visibleCount} preguntas`}
            {industryLabel ? ` para ${industryLabel}` : ""}
            {status !== "todas" && activeStatusLabel ? ` (${activeStatusLabel})` : ""}
          </p>
          <div className={styles.summaryActions}>
            {serverActiveCount > 0 ? (
              onClearServerFilters ? (
                <a
                  href={baseHref}
                  className={styles.clear}
                  onClick={(e) => {
                    setStatus("todas");
                    onClearServerFilters(e);
                  }}
                >
                  Quitar filtros
                </a>
              ) : (
                <Link href={baseHref} className={styles.clear} onClick={() => setStatus("todas")}>
                  Quitar filtros
                </Link>
              )
            ) : status !== "todas" ? (
              <button type="button" className={styles.clearBtn} onClick={() => setStatus("todas")}>
                Quitar filtros
              </button>
            ) : null}
            {visibleCount > 0 ? <PrintButton label="Imprimir esta lista" /> : null}
          </div>
        </div>

        {totalCount > 0 ? (
          <section
            className={styles.readiness}
            aria-label="Resumen de preparación"
            data-testid="readiness-bar"
          >
            <div className={styles.readinessHead}>
              <p className={styles.readinessTitle}>
                <strong>
                  {readiness.practiced} de {readiness.total}
                </strong>{" "}
                ensayadas ({readiness.percent} %)
              </p>
              <div className={styles.readinessStats}>
                <span
                  className={styles.readinessStat}
                  data-highlight={readiness.needsReview > 0 ? "true" : undefined}
                  data-testid="readiness-review-count"
                >
                  Por repasar: {readiness.needsReview}
                </span>
                <span className={styles.readinessStat} data-testid="readiness-bookmarked-count">
                  Guardadas: {readiness.bookmarked}
                </span>
              </div>
            </div>
            <div
              className={styles.readinessTrack}
              role="progressbar"
              aria-label="Progreso de preguntas ensayadas"
              aria-valuemin={0}
              aria-valuemax={readiness.total}
              aria-valuenow={readiness.practiced}
            >
              <div
                className={styles.readinessFill}
                style={{ inlineSize: `${readiness.percent}%` }}
              />
            </div>
          </section>
        ) : null}

        {notice}
      </div>

      {totalCount === 0 ? (
        serverEmptyState
      ) : visibleCount === 0 && status !== "todas" ? (
        <div className={styles.noPrint} data-testid="status-empty-state">
          <EmptyState
            title={STATUS_EMPTY_COPY[status].title}
            headingLevel="h2"
            action={
              <Button type="button" variant="secondary" onClick={() => setStatus("todas")}>
                Ver todas las preguntas
              </Button>
            }
          >
            <p>{STATUS_EMPTY_COPY[status].body}</p>
          </EmptyState>
        </div>
      ) : (
        visibleGroups.map((g) => (
          <section key={g.id} className={styles.group} aria-labelledby={`g-${g.id}`}>
            <h2 className={styles.groupTitle} id={`g-${g.id}`}>
              {g.plural}
            </h2>
            <ol className={styles.list}>{g.items.map((item) => item.node)}</ol>
          </section>
        ))
      )}
    </>
  );
}
