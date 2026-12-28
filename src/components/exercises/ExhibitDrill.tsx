"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Button, Tag } from "@/components/ui";
import {
  checkExhibitAnswer,
  EXHIBIT_SECTORS,
  EXHIBITS,
  filterExhibits,
  type BarsExhibit,
  type ExhibitCheckResult,
  type ExhibitFilter,
  type ExhibitOptionId,
  type TableExhibit,
} from "@/lib/exercises/exhibit-drill";
import { formatExhibitShareText } from "@/lib/share/format";
import { recordStudyActivity } from "@/lib/study/activity";
import styles from "./exhibit-drill.module.css";

const SPRINT_SECONDS = 90;
const STORAGE_KEY = "path.exhibit-drill.v1";

type LocalProgress = {
  masteredIds: string[];
  roundsCompleted: number;
};

const EMPTY_PROGRESS: LocalProgress = {
  masteredIds: [],
  roundsCompleted: 0,
};

function loadLocalProgress(): LocalProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<LocalProgress>;
    const validIds = new Set(EXHIBITS.map((e) => e.id));
    const masteredIds = Array.isArray(parsed.masteredIds)
      ? parsed.masteredIds.filter((id): id is string => typeof id === "string" && validIds.has(id))
      : [];
    const roundsCompleted =
      typeof parsed.roundsCompleted === "number" && Number.isFinite(parsed.roundsCompleted)
        ? Math.max(0, Math.floor(parsed.roundsCompleted))
        : 0;
    return { masteredIds: [...new Set(masteredIds)], roundsCompleted };
  } catch {
    return EMPTY_PROGRESS;
  }
}

function saveLocalProgress(progress: LocalProgress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Private browsing or full storage: keep drill working without failing.
  }
}

function formatClock(seconds: number): string {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, "0")}`;
}

const SVG_WIDTH = 380;
const SVG_LEFT = 8;
const SVG_BAR_MAX_W = 264;
const SVG_ROW_H = 74;
const SVG_PAD_TOP = 10;
const SVG_PAD_BOTTOM = 12;
const SVG_GRID_STOPS = [0, 0.25, 0.5, 0.75, 1] as const;

type Score = {
  correct: number;
  answered: number;
};

const EMPTY_SCORE: Score = {
  correct: 0,
  answered: 0,
};

function roundSummaryCopy(score: Score): string {
  if (score.answered === 0) {
    return "Reinicia la ronda para practicar la lectura ejecutiva de gráficos y tablas.";
  }
  const pct = Math.round((score.correct / score.answered) * 100);
  if (pct >= 80) {
    return "Lectura ejecutiva muy sólida. Identificas la palanca económica principal sin dejarte distraer por cifras de volumen.";
  }
  if (pct >= 50) {
    return "Buena base analítica. Repasa los ejercicios fallados fijándote en los cocientes clave (margen, payback y coste total) antes de abrir tu recomendación.";
  }
  return "En entrevistas de caso y finanzas evita resumir la cifra más grande: cruza siempre volumen con rentabilidad o coste para sacar una conclusión accionable.";
}

function buildChartDescription(exhibit: BarsExhibit): string {
  const { primaryMetric, secondaryMetric, items } = exhibit.bars;
  const rows = items.map(
    (item) =>
      `${item.label}: ${primaryMetric.label} ${item.primaryLabel}, ${secondaryMetric.label} ${item.secondaryLabel}.`,
  );
  return `${exhibit.bars.caption} ${rows.join(" ")}`;
}

function BarsFigure({ exhibit, revealed }: { exhibit: BarsExhibit; revealed: boolean }) {
  const titleId = useId();
  const descId = useId();
  const { bars } = exhibit;
  const svgHeight = SVG_PAD_TOP + bars.items.length * SVG_ROW_H + SVG_PAD_BOTTOM;

  return (
    <figure className={styles.exhibitFrame} data-testid="exhibit-chart">
      <ul className={styles.legend} aria-label="Leyenda del gráfico">
        <li className={styles.legendItem}>
          <span className={styles.swatchPrimary} aria-hidden="true" />
          <span>{bars.primaryMetric.label}</span>
        </li>
        <li className={styles.legendItem}>
          <span className={styles.swatchSecondary} aria-hidden="true" />
          <span>{bars.secondaryMetric.label}</span>
        </li>
      </ul>

      <svg
        className={styles.svgChart}
        viewBox={`0 0 ${SVG_WIDTH} ${svgHeight}`}
        role="img"
        aria-labelledby={`${titleId} ${descId}`}
      >
        <title id={titleId}>{exhibit.title}</title>
        <desc id={descId}>{buildChartDescription(exhibit)}</desc>

        {SVG_GRID_STOPS.map((stop) => {
          const x = SVG_LEFT + stop * SVG_BAR_MAX_W;
          return (
            <line
              key={stop}
              x1={x}
              y1={SVG_PAD_TOP}
              x2={x}
              y2={svgHeight - SVG_PAD_BOTTOM}
              className={stop === 0 ? styles.svgBaseline : styles.svgGridline}
            />
          );
        })}

        {bars.items.map((item, i) => {
          const y = SVG_PAD_TOP + i * SVG_ROW_H;
          const primaryW = Math.max(
            6,
            Math.round((item.primary / bars.primaryMetric.max) * SVG_BAR_MAX_W),
          );
          const secondaryW = Math.max(
            6,
            Math.round((item.secondary / bars.secondaryMetric.max) * SVG_BAR_MAX_W),
          );
          const isHighlighted = revealed && Boolean(item.highlight);

          return (
            <g key={item.label}>
              {isHighlighted ? (
                <>
                  <rect
                    x={0}
                    y={y - 4}
                    width={SVG_WIDTH}
                    height={66}
                    rx={8}
                    className={styles.svgHighlightBg}
                  />
                  <rect
                    x={0}
                    y={y - 4}
                    width={4}
                    height={66}
                    rx={2}
                    className={styles.svgHighlightBar}
                  />
                </>
              ) : null}

              <text x={SVG_LEFT} y={y + 13} className={styles.svgCategory}>
                {item.label}
              </text>

              <rect
                x={SVG_LEFT}
                y={y + 20}
                width={SVG_BAR_MAX_W}
                height={15}
                rx={3}
                className={styles.svgTrack}
              />
              <rect
                x={SVG_LEFT}
                y={y + 20}
                width={primaryW}
                height={15}
                rx={3}
                className={styles.svgBarPrimary}
              />
              <text x={SVG_LEFT + primaryW + 8} y={y + 32} className={styles.svgValuePrimary}>
                {item.primaryLabel}
              </text>

              <rect
                x={SVG_LEFT}
                y={y + 40}
                width={SVG_BAR_MAX_W}
                height={15}
                rx={3}
                className={styles.svgTrack}
              />
              <rect
                x={SVG_LEFT}
                y={y + 40}
                width={secondaryW}
                height={15}
                rx={3}
                className={styles.svgBarSecondary}
              />
              <text x={SVG_LEFT + secondaryW + 8} y={y + 52} className={styles.svgValueSecondary}>
                {item.secondaryLabel}
              </text>
            </g>
          );
        })}
      </svg>

      <figcaption className={styles.captionRow}>
        <span>{bars.caption}</span>
        <span className={styles.fictionalNote}>Datos ficticios para practicar</span>
      </figcaption>
    </figure>
  );
}

function TableFigure({ exhibit, revealed }: { exhibit: TableExhibit; revealed: boolean }) {
  const { table } = exhibit;

  return (
    <figure className={styles.exhibitFrame} data-testid="exhibit-table">
      <div className={styles.tableScroll} tabIndex={0} role="region" aria-label={table.regionLabel}>
        <table className={styles.table}>
          <caption className={styles.srOnly}>{table.caption}</caption>
          <thead>
            <tr>
              {table.columns.map((col) => (
                <th key={col.label} scope="col" data-align={col.align ?? "left"}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => {
              const rowKey = row.cells[0] ?? "";
              const isHighlighted = revealed && Boolean(row.highlight);
              return (
                <tr key={rowKey} data-highlight={isHighlighted ? "true" : undefined}>
                  {row.cells.map((cell, cellIndex) => {
                    const align = table.columns[cellIndex]?.align ?? "left";
                    if (cellIndex === 0) {
                      return (
                        <th key={`${rowKey}-${cellIndex}`} scope="row" data-align={align}>
                          {cell}
                        </th>
                      );
                    }
                    return (
                      <td key={`${rowKey}-${cellIndex}`} data-align={align}>
                        {cell}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <figcaption className={styles.captionRow}>
        <span>{table.caption}</span>
        <span className={styles.fictionalNote}>Datos ficticios para practicar</span>
      </figcaption>
    </figure>
  );
}

/**
 * Interactive zero-AI exhibit reading gym (SVG bar charts and accessible data tables).
 * Deterministic initial state so SSR and hydration match with zero layout shift.
 */
export function ExhibitDrill() {
  const questionId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const sectorRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusTargetRef = useRef<"none" | "next" | "title" | "restart">("none");

  const [filter, setFilter] = useState<ExhibitFilter>("todos");
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<ExhibitOptionId | null>(null);
  const [result, setResult] = useState<ExhibitCheckResult | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [sprintOn, setSprintOn] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(SPRINT_SECONDS);
  const [score, setScore] = useState<Score>(EMPTY_SCORE);
  const [completed, setCompleted] = useState(false);
  const [localProgress, setLocalProgress] = useState<LocalProgress>(EMPTY_PROGRESS);
  const [announcement, setAnnouncement] = useState("");
  const [shareState, setShareState] = useState<"idle" | "copied" | "failed">("idle");

  const exhibits = filterExhibits(filter);
  const currentExhibit = exhibits[index] ?? exhibits[0]!;
  const isAnswered = (selectedId !== null && result !== null) || timedOut;
  const isLast = index >= exhibits.length - 1;
  const activeSectorLabel = EXHIBIT_SECTORS.find((s) => s.id === filter)?.label ?? "Todos";

  // Hydrate saved local progress after mount (SSR stays deterministic).
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setLocalProgress(loadLocalProgress());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // Countdown timer when Sprint 90 s mode is active on an unanswered exhibit.
  useEffect(() => {
    if (!sprintOn || isAnswered || completed) return;
    if (secondsLeft <= 0) {
      /* eslint-disable react-hooks/set-state-in-effect */
      setTimedOut(true);
      setScore((prev) => ({ ...prev, answered: prev.answered + 1 }));
      setAnnouncement("Tiempo agotado. Revisa la conclusión ejecutiva y continúa.");
      /* eslint-enable react-hooks/set-state-in-effect */
      focusTargetRef.current = "next";
      return;
    }
    const id = window.setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [sprintOn, isAnswered, completed, secondsLeft]);

  // Manage focus after explicit user transitions (never on initial page load).
  useEffect(() => {
    const target = focusTargetRef.current;
    if (target === "none") return;
    focusTargetRef.current = "none";

    if (target === "next") {
      cardRef.current?.querySelector<HTMLButtonElement>("[data-next-exhibit]")?.focus();
    } else if (target === "title") {
      cardRef.current?.querySelector<HTMLElement>("[data-exhibit-heading]")?.focus();
    } else if (target === "restart") {
      cardRef.current?.querySelector<HTMLButtonElement>("[data-exhibit-restart]")?.focus();
    }
  }, [index, isAnswered, completed]);

  function resetRound(nextFilter: ExhibitFilter, announceText: string) {
    setFilter(nextFilter);
    setIndex(0);
    setSelectedId(null);
    setResult(null);
    setTimedOut(false);
    setSecondsLeft(SPRINT_SECONDS);
    setScore(EMPTY_SCORE);
    setCompleted(false);
    setAnnouncement(announceText);
  }

  function handleToggleSprint() {
    setSprintOn((prev) => {
      const next = !prev;
      setSecondsLeft(SPRINT_SECONDS);
      setAnnouncement(
        next
          ? `Sprint de ${SPRINT_SECONDS} segundos por gráfico activado.`
          : "Modo sin reloj activado.",
      );
      return next;
    });
  }

  function handleFilterChange(nextFilter: ExhibitFilter) {
    const nextList = filterExhibits(nextFilter);
    const label = EXHIBIT_SECTORS.find((s) => s.id === nextFilter)?.label ?? "Todos";
    resetRound(nextFilter, `Sector ${label}: ${nextList.length} gráficos disponibles.`);
  }

  function handleSectorKeyDown(e: KeyboardEvent<HTMLButtonElement>, currentIdx: number) {
    const last = EXHIBIT_SECTORS.length - 1;
    let nextIdx = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIdx = currentIdx === last ? 0 : currentIdx + 1;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIdx = currentIdx === 0 ? last : currentIdx - 1;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = last;
    }
    if (nextIdx < 0) return;
    e.preventDefault();
    const nextSector = EXHIBIT_SECTORS[nextIdx];
    if (!nextSector) return;
    handleFilterChange(nextSector.id);
    sectorRefs.current[nextIdx]?.focus();
  }

  function handleSelectOption(optionId: ExhibitOptionId) {
    if (isAnswered) return;
    const checked = checkExhibitAnswer(currentExhibit, optionId);
    setSelectedId(optionId);
    setResult(checked);
    setScore((prev) => ({
      correct: prev.correct + (checked.correct ? 1 : 0),
      answered: prev.answered + 1,
    }));
    recordStudyActivity();
    if (checked.correct) {
      setLocalProgress((prev) => {
        if (prev.masteredIds.includes(currentExhibit.id)) return prev;
        const next: LocalProgress = {
          ...prev,
          masteredIds: [...prev.masteredIds, currentExhibit.id],
        };
        saveLocalProgress(next);
        return next;
      });
    }
    focusTargetRef.current = "next";
  }

  function handleNext() {
    if (isLast) {
      focusTargetRef.current = "restart";
      setCompleted(true);
      setLocalProgress((prev) => {
        const next: LocalProgress = { ...prev, roundsCompleted: prev.roundsCompleted + 1 };
        saveLocalProgress(next);
        return next;
      });
      setAnnouncement(`Ronda completada. ${score.correct} aciertos de ${score.answered} gráficos.`);
      return;
    }
    const nextIdx = index + 1;
    focusTargetRef.current = "title";
    setIndex(nextIdx);
    setSelectedId(null);
    setResult(null);
    setTimedOut(false);
    setSecondsLeft(SPRINT_SECONDS);
    setAnnouncement(`Gráfico ${nextIdx + 1} de ${exhibits.length}.`);
  }

  function handleRestart() {
    focusTargetRef.current = "title";
    resetRound(filter, "Ronda reiniciada desde el primer gráfico.");
  }

  const isUrgent = sprintOn && !isAnswered && !completed && secondsLeft <= 15;
  const progressPct =
    sprintOn && !completed
      ? Math.round((secondsLeft / SPRINT_SECONDS) * 100)
      : completed
        ? 100
        : Math.round((score.answered / Math.max(1, exhibits.length)) * 100);
  const accuracyPct = score.answered > 0 ? Math.round((score.correct / score.answered) * 100) : 0;
  const shareText = formatExhibitShareText({
    correct: score.correct,
    total: score.answered,
    sectorLabel: activeSectorLabel,
    timedMode: sprintOn,
  });

  async function handleCopyShare() {
    try {
      await navigator.clipboard.writeText(shareText);
      setShareState("copied");
      setAnnouncement("Resultado copiado para compartir.");
    } catch {
      setShareState("failed");
      setAnnouncement("No se ha podido copiar al portapapeles.");
    }
  }

  return (
    <div ref={cardRef} className={styles.card} data-testid="exhibit-drill">
      <div className={styles.progressTrack} aria-hidden="true">
        <span
          className={styles.progressFill}
          data-urgent={isUrgent ? "true" : undefined}
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className={styles.toolbar}>
        <div role="radiogroup" aria-label="Sector de los gráficos" className={styles.sectors}>
          {EXHIBIT_SECTORS.map((sector, sectorIdx) => {
            const active = filter === sector.id;
            return (
              <button
                key={sector.id}
                ref={(el) => {
                  sectorRefs.current[sectorIdx] = el;
                }}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                className={styles.sectorBtn}
                onClick={() => handleFilterChange(sector.id)}
                onKeyDown={(e) => handleSectorKeyDown(e, sectorIdx)}
              >
                {sector.label}
              </button>
            );
          })}
        </div>

        <div className={styles.controlsRight}>
          <button
            type="button"
            className={styles.sprintToggle}
            aria-pressed={sprintOn}
            onClick={handleToggleSprint}
          >
            <span className={styles.sprintDot} aria-hidden="true" />
            <span>Sprint 90 s</span>
          </button>
        </div>
      </div>

      <div className={styles.statusGroup}>
        <div className={styles.statusMetrics}>
          <span className={styles.statusPill} data-testid="exhibit-progress">
            {completed
              ? `Completado (${exhibits.length}/${exhibits.length})`
              : `Gráfico ${index + 1} de ${exhibits.length}`}
          </span>
          <span className={styles.scorePill} data-testid="exhibit-score">
            Aciertos: {score.correct}/{score.answered}
          </span>
          {sprintOn && !completed ? (
            <span
              className={styles.timerPill}
              data-urgent={isUrgent ? "true" : undefined}
              data-testid="exhibit-timer"
            >
              Reloj: {formatClock(secondsLeft)}
            </span>
          ) : null}
        </div>
        <span className={styles.localPill} data-testid="exhibit-local-progress">
          Dominados en este navegador: {localProgress.masteredIds.length}/{EXHIBITS.length}
        </span>
      </div>

      <div className={styles.srOnly} role="status" aria-live="polite">
        {announcement}
      </div>

      {completed ? (
        <div className={styles.summary} data-testid="exhibit-summary">
          <div className={styles.summaryHead}>
            <Tag tone="accent" variant="mono">
              Ronda completada
            </Tag>
            <h3 className={styles.summaryTitle}>
              Has practicado {exhibits.length} gráficos y tablas
            </h3>
            <p className={styles.summaryText}>{roundSummaryCopy(score)}</p>
          </div>

          <dl className={styles.summaryGrid}>
            <div className={styles.summaryStat}>
              <dt>Aciertos</dt>
              <dd>
                {score.correct} / {score.answered}
              </dd>
            </div>
            <div className={styles.summaryStat}>
              <dt>Precisión</dt>
              <dd>{accuracyPct} %</dd>
            </div>
            <div className={styles.summaryStat}>
              <dt>Sector</dt>
              <dd>{activeSectorLabel}</dd>
            </div>
          </dl>

          <div className={styles.shareBox} data-testid="exhibit-share-card">
            <p className={styles.shareLabel}>Comparte tu resultado sin rastreo ni cookies</p>
            <p className={styles.sharePreview}>{shareText}</p>
          </div>

          <div className={styles.actions}>
            <Button type="button" variant="primary" onClick={handleCopyShare}>
              Copiar resultado
            </Button>
            <Button
              type="button"
              variant="secondary"
              data-exhibit-restart="true"
              onClick={() => {
                setShareState("idle");
                handleRestart();
              }}
            >
              Reiniciar ronda
            </Button>
            {filter !== "todos" ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setShareState("idle");
                  handleFilterChange("todos");
                }}
              >
                Practicar todos los sectores
              </Button>
            ) : null}
          </div>
          {shareState === "copied" ? (
            <p className={styles.shareFeedback} role="status">
              Resultado copiado. Listo para pegar en WhatsApp o LinkedIn.
            </p>
          ) : shareState === "failed" ? (
            <p className={styles.shareFeedback} role="status">
              No hemos podido acceder al portapapeles; puedes copiar el texto de arriba manualmente.
            </p>
          ) : null}
        </div>
      ) : (
        <div className={styles.stage}>
          <div className={styles.stageHead}>
            <div className={styles.meta}>
              <Tag tone="accent" variant="mono">
                {currentExhibit.sectorLabel}
              </Tag>
              <span className={styles.kindLabel}>
                {currentExhibit.kind === "bars" ? "Gráfico de barras" : "Tabla de datos"}
              </span>
            </div>

            <h3
              className={styles.exhibitTitle}
              tabIndex={-1}
              data-exhibit-heading="true"
              data-testid="exhibit-title"
            >
              {currentExhibit.title}
            </h3>
            <p className={styles.exhibitSubtitle}>{currentExhibit.subtitle}</p>
          </div>

          <div className={styles.workspace} data-kind={currentExhibit.kind}>
            {currentExhibit.kind === "bars" ? (
              <BarsFigure exhibit={currentExhibit} revealed={isAnswered} />
            ) : (
              <TableFigure exhibit={currentExhibit} revealed={isAnswered} />
            )}

            <div className={styles.questionBlock}>
              <p id={questionId} className={styles.question}>
                {currentExhibit.question}
              </p>

              <div
                className={styles.options}
                role="group"
                aria-labelledby={questionId}
                data-kind={currentExhibit.kind}
                data-testid="exhibit-options"
              >
                {currentExhibit.options.map((option) => {
                  const isSelected = selectedId === option.id;
                  const isCorrectOption = option.id === currentExhibit.correctId;
                  let state: "idle" | "correct" | "wrong" | "missed" | "muted" = "idle";
                  if (isAnswered) {
                    if (isSelected && isCorrectOption) state = "correct";
                    else if (isSelected && !isCorrectOption) state = "wrong";
                    else if (!isSelected && isCorrectOption) state = "missed";
                    else state = "muted";
                  }

                  return (
                    <button
                      key={option.id}
                      type="button"
                      className={styles.optionBtn}
                      aria-pressed={isSelected}
                      disabled={isAnswered}
                      data-state={state}
                      data-option-id={option.id}
                      onClick={() => handleSelectOption(option.id)}
                    >
                      <span className={styles.optionKey} aria-hidden="true">
                        {option.id.toUpperCase()}
                      </span>
                      <span className={styles.optionBody}>
                        <span className={styles.optionText}>{option.text}</span>
                        {state === "correct" ? (
                          <span className={styles.optionBadge}>
                            <Tag tone="success" variant="outline">
                              Correcta
                            </Tag>
                          </span>
                        ) : null}
                        {state === "wrong" ? (
                          <span className={styles.optionBadge}>
                            <Tag tone="danger" variant="outline">
                              Tu elección
                            </Tag>
                          </span>
                        ) : null}
                        {state === "missed" ? (
                          <span className={styles.optionBadge}>
                            <Tag tone="success" variant="outline">
                              Mejor conclusión
                            </Tag>
                          </span>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {isAnswered ? (
            <div
              className={styles.feedback}
              data-verdict={result?.correct ? "correct" : "wrong"}
              role="status"
              aria-live="polite"
              data-testid="exhibit-feedback"
            >
              <div className={styles.feedbackHead}>
                <div className={styles.verdictRow}>
                  <Tag tone={result?.correct ? "success" : "danger"} variant="outline">
                    {timedOut
                      ? "Tiempo agotado"
                      : result?.correct
                        ? "Lectura acertada"
                        : "Revisa el foco"}
                  </Tag>
                  <p className={styles.verdict}>
                    {result?.correct
                      ? "Buena síntesis para abrir tu recomendación."
                      : `La opción ${currentExhibit.correctId.toUpperCase()} captura mejor el impacto económico principal.`}
                  </p>
                </div>
              </div>

              <div className={styles.feedbackGrid}>
                <div className={styles.insightBox}>
                  <p className={styles.insightLabel}>Conclusión ejecutiva</p>
                  <p className={styles.insightText}>{currentExhibit.synthesis}</p>
                </div>
                <div className={styles.insightBox}>
                  <p className={styles.insightLabel}>Siguiente pregunta clave</p>
                  <p className={styles.insightText}>{currentExhibit.followUp}</p>
                </div>
              </div>

              <div className={styles.actions}>
                <Button
                  type="button"
                  variant="primary"
                  data-next-exhibit="true"
                  onClick={handleNext}
                >
                  {isLast ? "Ver resumen de la ronda" : "Siguiente gráfico"}
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
