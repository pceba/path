"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatBar, type StatBarItem } from "@/components/ui/StatBar";
import { Tag } from "@/components/ui/Tag";
import { toast } from "@/components/ui/Toast";
import { useListRemovalFocus, useReturnFocus } from "@/lib/a11y/focus";
import {
  averageScore,
  practisedModes,
  trendFor,
  type CriterionTrend,
  type HistoryEntry,
} from "@/lib/practice/history";
import { getModeMeta } from "@/lib/practice/mode-meta";
import { formatClock } from "@/lib/practice/timer";
import { clearHistory, deleteSession } from "@/lib/practice/use-history";
import styles from "./practice.module.css";

const SHOWN = 6;

const dateFmt = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short" });
const scoreFmt = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });

/** Bars for the scores so far, oldest to newest; decorative, the text says the same. */
function Spark({ scores }: { scores: number[] }) {
  const last = scores.slice(-6);
  return (
    <span className={styles.spark} aria-hidden="true">
      {last.map((s, i) => (
        <i
          key={i}
          style={{ blockSize: `${s * 20}%` }}
          data-latest={i === last.length - 1 || undefined}
        />
      ))}
    </span>
  );
}

function trendText(t: CriterionTrend): string {
  if (t.delta === null) return "Primera sesión";
  if (t.delta === 0) return "Igual que la anterior";
  return `${t.delta > 0 ? "+" : "−"}${Math.abs(t.delta)} frente a la anterior`;
}

function toItems(trend: CriterionTrend[]): StatBarItem[] {
  return trend.map((t) => ({
    label: t.label,
    value: (
      <>
        {t.latest}
        <span className={styles.scoreMax}>/5</span>
      </>
    ),
    hint: (
      <span className={styles.trendHint}>
        <Spark scores={t.scores} />
        <span>{trendText(t)}</span>
      </span>
    ),
  }));
}

function sessionLabel(e: HistoryEntry): string {
  return `${dateFmt.format(new Date(e.date))}, ${getModeMeta(e.mode).title}`;
}

/**
 * "Tu progreso": the scores and compact feedback takeaways of past sessions in this browser,
 * a small trend per rubric criterion, and a way to delete one session or all of them. Never holds
 * the conversation.
 */
export function HistoryPanel({ history }: { history: HistoryEntry[] }) {
  const [all, setAll] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const heading = useRef<HTMLHeadingElement>(null);
  const deleteBtnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const clearTriggerRef = useRef<HTMLButtonElement>(null);
  const confirmGroupRef = useRef<HTMLDivElement>(null);

  const modes = practisedModes(history);
  const recent = [...history].reverse();
  const visible = all ? recent : recent.slice(0, SHOWN);
  const visibleIds = visible.map((e) => e.id);

  const { recordRemoval } = useListRemovalFocus(
    visibleIds,
    (id) => deleteBtnRefs.current.get(id),
    heading,
  );
  useReturnFocus(confirming, clearTriggerRef, heading, { initialFocusRef: confirmGroupRef });

  function toggleExpanded(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function removeOne(e: HistoryEntry) {
    recordRemoval(e.id);
    setExpandedIds((prev) => {
      if (!prev.has(e.id)) return prev;
      const next = new Set(prev);
      next.delete(e.id);
      return next;
    });
    deleteSession(e.id);
    toast("Sesión borrada");
  }

  function removeAll() {
    clearHistory();
    setExpandedIds(new Set());
    setConfirming(false);
    toast("Historial borrado de este navegador");
  }

  return (
    <section className={styles.history} aria-labelledby="progreso-titulo">
      <div className={styles.historyHead}>
        <h2 id="progreso-titulo" className={styles.historyTitle} ref={heading} tabIndex={-1}>
          Tu progreso
        </h2>
        <p className={styles.muted}>
          Puntuaciones de 1 a 5 que puso la IA al final de cada sesión. Se guardan solo en este
          navegador y sin la conversación; las tendencias comparan cada criterio con la sesión
          anterior del mismo tipo.
        </p>
      </div>

      {history.length === 0 ? (
        <EmptyState title="Aún no hay sesiones" headingLevel="h3" compact>
          Cuando termines una práctica y pidas el feedback, aquí verás cómo evolucionas en cada
          criterio.
        </EmptyState>
      ) : (
        <>
          {modes.map((id) => (
            <div key={id} className={styles.trendBlock}>
              <h3 className={styles.trendTitle}>
                {getModeMeta(id).title}{" "}
                <Tag variant="mono">
                  {history.filter((e) => e.mode === id).length}{" "}
                  {history.filter((e) => e.mode === id).length === 1 ? "sesión" : "sesiones"}
                </Tag>
              </h3>
              <StatBar
                label={`Última puntuación por criterio: ${getModeMeta(id).title}`}
                items={toItems(trendFor(history, id))}
              />
            </div>
          ))}

          <div className={styles.trendBlock}>
            <h3 className={styles.trendTitle}>Últimas sesiones</h3>
            <ul className={styles.sessions}>
              {visible.map((e) => {
                const isExpanded = expandedIds.has(e.id);
                const detailsId = `session-detail-${e.id}`;
                const label = sessionLabel(e);
                const modeRubric = getModeMeta(e.mode).rubric;
                const hasQualitative =
                  Boolean(e.summary) ||
                  Boolean(e.comments && Object.keys(e.comments).length > 0) ||
                  Boolean(e.nextSteps?.length);
                return (
                  <li key={e.id} className={styles.session}>
                    <div className={styles.sessionRow}>
                      <div className={styles.sessionMain}>
                        <p className={styles.sessionTitle}>{label}</p>
                        <p className={styles.muted}>
                          Media {scoreFmt.format(averageScore(e))}/5
                          {e.seconds !== null ? `, ${formatClock(e.seconds)}` : ""}
                          {e.turns
                            ? `, ${e.turns} ${e.turns === 1 ? "respuesta" : "respuestas"}`
                            : ""}
                        </p>
                      </div>
                      <div className={styles.sessionActions}>
                        <Button
                          variant="ghost"
                          aria-expanded={isExpanded}
                          aria-controls={detailsId}
                          aria-label={
                            isExpanded
                              ? `Ocultar detalle de la sesión del ${label}`
                              : `Ver detalle de la sesión del ${label}`
                          }
                          onClick={() => toggleExpanded(e.id)}
                        >
                          {isExpanded ? "Ocultar detalle" : "Ver detalle"}
                        </Button>
                        <Button
                          ref={(el) => {
                            if (el) deleteBtnRefs.current.set(e.id, el);
                            else deleteBtnRefs.current.delete(e.id);
                          }}
                          variant="ghost"
                          onClick={() => removeOne(e)}
                          aria-label={`Borrar la sesión del ${label}`}
                        >
                          Borrar
                        </Button>
                      </div>
                    </div>
                    {isExpanded ? (
                      <div
                        id={detailsId}
                        className={styles.sessionDetail}
                        role="region"
                        aria-label={`Detalle de la sesión del ${label}`}
                      >
                        {e.summary ? <p className={styles.sessionSummary}>{e.summary}</p> : null}
                        <dl className={styles.sessionCriteria}>
                          {modeRubric.map((criterion) => {
                            const score = e.scores[criterion.id];
                            const comment = e.comments?.[criterion.id];
                            if (score === undefined && !comment) return null;
                            return (
                              <div key={criterion.id} className={styles.sessionCriterion}>
                                <dt className={styles.sessionCriterionHead}>
                                  <span className={styles.sessionCriterionLabel}>
                                    {criterion.label}
                                  </span>
                                  <span className={styles.sessionCriterionScore}>
                                    {score !== undefined ? `${score}/5` : "Sin evaluar"}
                                  </span>
                                </dt>
                                {comment ? (
                                  <dd className={styles.sessionCriterionComment}>{comment}</dd>
                                ) : null}
                              </div>
                            );
                          })}
                        </dl>
                        {e.nextSteps?.length ? (
                          <div className={styles.sessionSteps}>
                            <p className={styles.sessionStepsTitle}>Siguientes pasos</p>
                            <ol className={styles.sessionStepsList}>
                              {e.nextSteps.map((step, index) => (
                                <li key={`${e.id}-step-${index}`}>{step}</li>
                              ))}
                            </ol>
                          </div>
                        ) : null}
                        {!hasQualitative ? (
                          <p className={styles.muted}>
                            Esta sesión solo guardó puntuaciones numéricas.
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            {recent.length > SHOWN ? (
              <Button variant="ghost" onClick={() => setAll((v) => !v)} aria-expanded={all}>
                {all ? "Ver menos" : `Ver todas (${recent.length})`}
              </Button>
            ) : null}
          </div>

          <div className={styles.toolbar}>
            {confirming ? (
              <div
                ref={confirmGroupRef}
                tabIndex={-1}
                role="group"
                aria-label="Confirmar borrado"
                className={styles.confirm}
              >
                <p className={styles.muted}>
                  ¿Borrar las {history.length} {history.length === 1 ? "sesión" : "sesiones"}{" "}
                  guardadas en este navegador? No se puede deshacer.
                </p>
                <Button variant="danger" onClick={removeAll}>
                  Sí, borrar todo
                </Button>
                <Button variant="ghost" onClick={() => setConfirming(false)}>
                  Cancelar
                </Button>
              </div>
            ) : (
              <Button ref={clearTriggerRef} variant="secondary" onClick={() => setConfirming(true)}>
                Borrar todo el historial
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
