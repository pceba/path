"use client";

import { useRef, useState } from "react";
import { EmptyArt } from "@/components/art";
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
 * "Tu progreso": the scores of past sessions in this browser, a small trend per rubric criterion,
 * and a way to delete one session or all of them. Never holds the conversation.
 */
export function HistoryPanel({ history }: { history: HistoryEntry[] }) {
  const [all, setAll] = useState(false);
  const [confirming, setConfirming] = useState(false);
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

  function removeOne(e: HistoryEntry) {
    recordRemoval(e.id);
    deleteSession(e.id);
    toast("Sesión borrada");
  }

  function removeAll() {
    clearHistory();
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
        <EmptyState
          illustration={<EmptyArt kind="tracker" />}
          title="Aún no hay sesiones"
          headingLevel="h3"
          compact
        >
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
              {visible.map((e) => (
                <li key={e.id} className={styles.session}>
                  <div className={styles.sessionMain}>
                    <p className={styles.sessionTitle}>{sessionLabel(e)}</p>
                    <p className={styles.muted}>
                      Media {scoreFmt.format(averageScore(e))}/5
                      {e.seconds !== null ? `, ${formatClock(e.seconds)}` : ""}
                      {e.turns ? `, ${e.turns} ${e.turns === 1 ? "respuesta" : "respuestas"}` : ""}
                    </p>
                  </div>
                  <Button
                    ref={(el) => {
                      if (el) deleteBtnRefs.current.set(e.id, el);
                      else deleteBtnRefs.current.delete(e.id);
                    }}
                    variant="ghost"
                    onClick={() => removeOne(e)}
                    aria-label={`Borrar la sesión del ${sessionLabel(e)}`}
                  >
                    Borrar
                  </Button>
                </li>
              ))}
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
