"use client";

import { useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useReturnFocus } from "@/lib/a11y/focus";
import { INDUSTRIES, industryHref, type IndustrySlug } from "../../../content/catalog";
import { INDUSTRY_NOTES } from "@/components/home/industries/notes";
import {
  Button,
  ButtonLink,
  Chip,
  EmptyState,
  ROUTES,
  Segmented,
  Tag,
  type SegmentedOption,
} from "@/components/ui";
import {
  aggregateStudyState,
  exportAllStudyData,
  exportStudyNotesMarkdown,
  getStudyStorageFingerprint,
  resetAllStudyData,
  type StudySnapshot,
} from "@/lib/study/aggregate";
import {
  daysUntilInterview,
  generateStudyPlan,
  HORIZONS,
  isValidIndustrySlug,
  isValidIsoDate,
  saveStudyPlan,
  subscribeStudyStorage,
  TASK_KIND_LABELS,
  togglePlanTask,
  toLocalIsoDate,
  type StudyHorizon,
} from "@/lib/study/planner";
import styles from "./study-cockpit.module.css";

const SERVER_FINGERPRINT = "";

/** The photo of the guide, cropped as a strip. Decorative: the name is right below. */
function IndustryPhoto({ slug }: { slug: IndustrySlug }) {
  const { photo } = INDUSTRY_NOTES[slug];
  return photo ? (
    <Image
      src={photo.src}
      alt=""
      sizes="(min-width: 68rem) 24rem, (min-width: 44rem) 50vw, 100vw"
      className={styles.industryPhoto}
    />
  ) : null;
}

const HORIZON_OPTIONS: SegmentedOption<StudyHorizon>[] = HORIZONS.map((horizon) => ({
  value: horizon.id,
  label: horizon.shortLabel,
}));

function triggerBrowserDownload(filename: string, content: string, mimeType: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // Ignore environments where Blob/URL download is restricted.
  }
}

function formatCountdown(days: number): { text: string; tone: "accent" | "success" | "muted" } {
  if (days === 0) return { text: "Hoy es el día", tone: "success" };
  if (days === 1) return { text: "Falta 1 día", tone: "accent" };
  if (days > 1) return { text: `Faltan ${days} días`, tone: "accent" };
  const ago = Math.abs(days);
  return {
    text: ago === 1 ? "Fue hace 1 día" : `Fue hace ${ago} días`,
    tone: "muted",
  };
}

function formatSavedDate(iso: string): string {
  if (!iso) return "";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("es-ES", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(parsed);
  } catch {
    return iso.slice(0, 10);
  }
}

function createEmptySnapshot(): StudySnapshot {
  return aggregateStudyState({});
}

export function StudyCockpitSkeleton() {
  return (
    <div className={styles.stack} aria-busy="true" aria-label="Cargando tu espacio de estudio">
      <div className={styles.statGrid}>
        {[0, 1, 2, 3].map((slot) => (
          <div key={slot} className={`${styles.statCard} ${styles.skeletonBlock}`} />
        ))}
      </div>
      <div className={`${styles.resumeCard} ${styles.skeletonBand}`} />
    </div>
  );
}

export function StudyCockpit() {
  const searchParams = useSearchParams();
  const dateInputId = useId();

  const fingerprint = useSyncExternalStore(
    subscribeStudyStorage,
    () => getStudyStorageFingerprint(),
    () => SERVER_FINGERPRINT,
  );
  const mounted = fingerprint !== SERVER_FINGERPRINT;

  const snapshot = useMemo(
    () => (mounted ? aggregateStudyState() : createEmptySnapshot()),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fingerprint invalidates when localStorage changes
    [mounted, fingerprint],
  );

  const rawQueryIndustry = searchParams.get("industria");
  const queryIndustry = isValidIndustrySlug(rawQueryIndustry) ? rawQueryIndustry : null;

  const [industryOverride, setIndustryOverride] = useState<IndustrySlug | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const resetTriggerRef = useRef<HTMLButtonElement>(null);
  const confirmBoxRef = useRef<HTMLDivElement>(null);

  useReturnFocus(confirmingReset, resetTriggerRef, undefined, {
    initialFocusRef: confirmBoxRef,
  });

  const activeIndustry: IndustrySlug =
    industryOverride ?? queryIndustry ?? snapshot.plan?.industry ?? "consultoria";
  const activeHorizon: StudyHorizon = snapshot.plan?.horizon ?? "2-semanas";
  const activeDate: string = snapshot.plan?.interviewDate ?? "";
  const completedTaskIds = useMemo(
    () => new Set(snapshot.plan?.completedTaskIds ?? []),
    [snapshot.plan],
  );

  const phases = useMemo(
    () => generateStudyPlan(activeIndustry, activeHorizon),
    [activeIndustry, activeHorizon],
  );
  const allPlanTasks = useMemo(() => phases.flatMap((phase) => phase.tasks), [phases]);
  const planTotalCount = allPlanTasks.length;
  const planDoneCount = useMemo(
    () => allPlanTasks.filter((task) => completedTaskIds.has(task.id)).length,
    [allPlanTasks, completedTaskIds],
  );
  const planPct = planTotalCount > 0 ? Math.round((planDoneCount / planTotalCount) * 100) : 0;

  const activeHorizonInfo = HORIZONS.find((h) => h.id === activeHorizon) ?? HORIZONS[1]!;
  const countdownDays = mounted && activeDate ? daysUntilInterview(activeDate) : null;
  const countdownBadge = countdownDays !== null ? formatCountdown(countdownDays) : null;

  function updatePlan(next: {
    industry?: IndustrySlug;
    horizon?: StudyHorizon;
    interviewDate?: string | null;
  }) {
    const industry = next.industry ?? activeIndustry;
    const horizon = next.horizon ?? activeHorizon;
    const interviewDate =
      next.interviewDate !== undefined
        ? next.interviewDate
        : (snapshot.plan?.interviewDate ?? null);
    saveStudyPlan({
      industry,
      horizon,
      interviewDate,
      completedTaskIds: snapshot.plan?.completedTaskIds ?? [],
    });
  }

  function handleSelectIndustry(slug: IndustrySlug) {
    setIndustryOverride(slug);
    updatePlan({ industry: slug });
  }

  function handleSelectHorizon(horizon: StudyHorizon) {
    updatePlan({ horizon });
  }

  function handleDateChange(rawValue: string) {
    const clean = isValidIsoDate(rawValue) ? rawValue : null;
    updatePlan({ interviewDate: clean });
  }

  function handleToggleTask(taskId: string) {
    togglePlanTask(taskId, {
      industry: activeIndustry,
      horizon: activeHorizon,
      interviewDate: snapshot.plan?.interviewDate ?? null,
    });
  }

  function handleDownloadNotes() {
    const md = exportStudyNotesMarkdown();
    const today = toLocalIsoDate();
    triggerBrowserDownload(`path-apuntes-${today}.md`, md, "text/markdown;charset=utf-8");
    setStatusMessage("Apuntes descargados en formato Markdown.");
  }

  function handleDownloadBackup() {
    const data = exportAllStudyData();
    const today = toLocalIsoDate();
    triggerBrowserDownload(
      `path-estudio-${today}.json`,
      `${JSON.stringify(data, null, 2)}\n`,
      "application/json;charset=utf-8",
    );
    setStatusMessage("Copia local descargada en JSON.");
  }

  function handleConfirmReset() {
    resetAllStudyData();
    setIndustryOverride(null);
    setConfirmingReset(false);
    setStatusMessage("Se han borrado todos tus datos locales de estudio en este navegador.");
  }

  const mathAccuracy =
    snapshot.gym.mathTotalAttempted > 0
      ? Math.round((snapshot.gym.mathTotalCorrect / snapshot.gym.mathTotalAttempted) * 100)
      : null;

  return (
    <div className={styles.stack}>
      {/* Band 1: Summary stats & single best resume action */}
      <section aria-labelledby="resumen-h" className={styles.band}>
        <h2 id="resumen-h" className="sr-only">
          Resumen de avance y retoma
        </h2>

        <div className={styles.statGrid}>
          <figure className={styles.statCard}>
            <figcaption className={styles.statLabel}>Capítulos leídos</figcaption>
            <p className={styles.statValue}>
              {snapshot.totalChaptersRead}
              <span className={styles.statDenom}> / {snapshot.totalChapters}</span>
            </p>
            <p className={styles.statMeta}>En las 7 guías de industria</p>
          </figure>

          <figure className={styles.statCard}>
            <figcaption className={styles.statLabel}>Simuladores hechos</figcaption>
            <p className={styles.statValue}>
              {snapshot.simulatorsDone}
              <span className={styles.statDenom}> / {snapshot.totalSimulators}</span>
            </p>
            <p className={styles.statMeta}>Un ejercicio guiado por sector</p>
          </figure>

          <figure className={styles.statCard}>
            <figcaption className={styles.statLabel}>Racha local</figcaption>
            <p className={styles.statValue}>
              {snapshot.streakDays}
              <span className={styles.statDenom}>
                {" "}
                {snapshot.streakDays === 1 ? "día" : "días"}
              </span>
            </p>
            <p className={styles.statMeta}>
              {snapshot.activeLast7} {snapshot.activeLast7 === 1 ? "día activo" : "días activos"} en
              los últimos 7
            </p>
          </figure>

          <figure className={styles.statCard}>
            <figcaption className={styles.statLabel}>Repasos pendientes</figcaption>
            <p className={styles.statValue}>{snapshot.reviewQueueCount}</p>
            <p className={styles.statMeta}>
              {snapshot.reviewQueueCount === 0
                ? "Todo al día en este navegador"
                : "Conceptos, tarjetas y preguntas"}
            </p>
          </figure>
        </div>

        <div className={styles.resumeCard}>
          <div className={styles.resumeCopy}>
            <p className={styles.eyebrow}>
              {snapshot.resumeTarget ? snapshot.resumeTarget.eyebrow : "Seguir ahora"}
            </p>
            <h3 className={styles.resumeTitle}>
              {snapshot.resumeTarget
                ? snapshot.resumeTarget.title
                : "Empieza eligiendo tu industria objetivo"}
            </h3>
            <p className={styles.resumeSubtitle}>
              {snapshot.resumeTarget
                ? snapshot.resumeTarget.subtitle
                : "Marca capítulos como leídos, configura tu plan abajo o prueba un ejercicio sin IA. Tu progreso aparecerá aquí automáticamente."}
            </p>
          </div>
          <div className={styles.resumeActions}>
            {snapshot.resumeTarget ? (
              <ButtonLink href={snapshot.resumeTarget.href} variant="primary" arrow>
                {snapshot.resumeTarget.label}
              </ButtonLink>
            ) : (
              <>
                <ButtonLink href={ROUTES.industries} variant="primary" arrow>
                  Explorar industrias
                </ButtonLink>
                <ButtonLink href={ROUTES.exercises} variant="secondary">
                  Ejercicios sin IA
                </ButtonLink>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Band 2: Interview sprint planner */}
      <section aria-labelledby="plan-h" className={styles.band}>
        <div className={styles.bandHead}>
          <div>
            <h2 id="plan-h" className={styles.bandTitle}>
              Plan para tu entrevista
            </h2>
            <p className={styles.bandLead}>
              Elige industria y tiempo disponible. El plan agrupa las guías, ejercicios y
              herramientas de Path en orden práctico.
            </p>
          </div>
          {countdownBadge ? (
            <div className={styles.countdownWrap}>
              <Tag tone={countdownBadge.tone} variant="solid">
                {countdownBadge.text}
              </Tag>
            </div>
          ) : null}
        </div>

        <div className={styles.plannerPanel}>
          <div className={styles.plannerControls}>
            <div className={styles.controlBlock}>
              <span className={styles.controlLabel}>Industria objetivo</span>
              <div className={styles.chipRow} role="group" aria-label="Industria objetivo">
                {INDUSTRIES.map((industry) => (
                  <Chip
                    key={industry.slug}
                    pressed={activeIndustry === industry.slug}
                    onClick={() => handleSelectIndustry(industry.slug)}
                  >
                    {industry.short ?? industry.title}
                  </Chip>
                ))}
              </div>
            </div>

            <div className={styles.controlSplit}>
              <div className={styles.controlBlock}>
                <span className={styles.controlLabel}>Horizonte de preparación</span>
                <Segmented
                  label="Horizonte de preparación"
                  options={HORIZON_OPTIONS}
                  value={activeHorizon}
                  onChange={handleSelectHorizon}
                />
                <p className={styles.controlHint}>{activeHorizonInfo.summary}</p>
              </div>

              <div className={styles.controlBlock}>
                <label htmlFor={dateInputId} className={styles.controlLabel}>
                  Fecha de entrevista (opcional)
                </label>
                <div className={styles.dateRow}>
                  <input
                    id={dateInputId}
                    type="date"
                    className={styles.dateInput}
                    value={activeDate}
                    onChange={(event) => handleDateChange(event.target.value)}
                  />
                  {activeDate ? (
                    <button
                      type="button"
                      className={styles.clearDateButton}
                      onClick={() => handleDateChange("")}
                    >
                      Quitar fecha
                    </button>
                  ) : null}
                </div>
                <p className={styles.controlHint}>
                  Solo sirve para mostrar la cuenta atrás en este navegador.
                </p>
              </div>
            </div>
          </div>

          <div className={styles.planProgress}>
            <div className={styles.planProgressHead}>
              <span className={styles.planProgressLabel}>
                {planDoneCount} de {planTotalCount} pasos completados
              </span>
              <span className={styles.planProgressPct}>{planPct}%</span>
            </div>
            <div
              className={styles.progressTrack}
              role="progressbar"
              aria-label="Progreso del plan de entrevista"
              aria-valuemin={0}
              aria-valuemax={planTotalCount}
              aria-valuenow={planDoneCount}
            >
              <div className={styles.progressFill} style={{ width: `${planPct}%` }} />
            </div>
          </div>

          <div className={styles.phaseList}>
            {phases.map((phase) => (
              <div key={phase.id} className={styles.phaseBlock}>
                <div className={styles.phaseHeader}>
                  <h3 className={styles.phaseTitle}>{phase.title}</h3>
                  <span className={styles.phaseWindow}>{phase.window}</span>
                </div>
                <ul className={styles.taskList}>
                  {phase.tasks.map((task) => {
                    const checked = completedTaskIds.has(task.id);
                    const checkboxId = `plan-task-${task.id}`;
                    return (
                      <li
                        key={task.id}
                        className={`${styles.taskRow} ${checked ? styles.taskDone : ""}`}
                      >
                        <label htmlFor={checkboxId} className={styles.taskCheck}>
                          <input
                            id={checkboxId}
                            type="checkbox"
                            className={styles.checkbox}
                            checked={checked}
                            onChange={() => handleToggleTask(task.id)}
                          />
                          <span className={styles.taskContent}>
                            <span className={styles.taskTitleRow}>
                              <span className={styles.taskTitle}>{task.title}</span>
                              <Tag tone={checked ? "success" : "neutral"} variant="mono">
                                {TASK_KIND_LABELS[task.kind]}
                              </Tag>
                            </span>
                            <span className={styles.taskDetail}>{task.detail}</span>
                          </span>
                        </label>
                        <Link href={task.href} className={styles.taskLink}>
                          Abrir <span aria-hidden="true">→</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Band 3: Progress across all 7 industries */}
      <section aria-labelledby="industrias-avance-h" className={styles.band}>
        <div className={styles.bandHead}>
          <div>
            <h2 id="industrias-avance-h" className={styles.bandTitle}>
              Tu avance por industria
            </h2>
            <p className={styles.bandLead}>
              Cada guía tiene 10 capítulos y un ejercicio propio. El porcentaje combina lectura (70
              %) y simulador completado (30 %).
            </p>
          </div>
        </div>

        <ul className={styles.industryGrid}>
          {snapshot.byIndustry.map((item) => {
            const chapterPct =
              item.totalCount > 0 ? Math.round((item.readCount / item.totalCount) * 100) : 0;
            return (
              <li key={item.slug} className={styles.industryCard}>
                <IndustryPhoto slug={item.slug} />
                <div className={styles.industryTop}>
                  <h3 className={styles.industryTitle}>
                    <Link href={industryHref(item.slug)} className={styles.industryTitleLink}>
                      {item.title}
                    </Link>
                  </h3>
                  <span className={styles.readinessBadge}>{item.readinessPct}%</span>
                </div>

                <div className={styles.industryBarWrap}>
                  <div className={styles.industryMetaRow}>
                    <span className={styles.industryCount}>
                      {item.readCount} de {item.totalCount} capítulos
                    </span>
                    <Tag tone={item.simulatorDone ? "success" : "muted"} variant="outline">
                      {item.simulatorDone ? "Simulador hecho" : "Simulador pendiente"}
                    </Tag>
                  </div>
                  <div
                    className={styles.progressTrack}
                    role="progressbar"
                    aria-label={`Capítulos leídos de ${item.title}`}
                    aria-valuemin={0}
                    aria-valuemax={item.totalCount}
                    aria-valuenow={item.readCount}
                  >
                    <div className={styles.progressFill} style={{ width: `${chapterPct}%` }} />
                  </div>
                </div>

                <div className={styles.industryLinks}>
                  {item.nextChapterHref && item.nextChapterTitle ? (
                    <Link href={item.nextChapterHref} className={styles.inlineLink}>
                      Siguiente: {item.nextChapterTitle} <span aria-hidden="true">→</span>
                    </Link>
                  ) : (
                    <Link href={industryHref(item.slug)} className={styles.inlineLink}>
                      Guía completada <span aria-hidden="true">→</span>
                    </Link>
                  )}
                  <Link href={item.exerciseHref} className={styles.inlineLinkMuted}>
                    {item.simulatorDone ? "Repetir simulador" : "Abrir simulador"}{" "}
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Band 4: Saved chapters and personal notes */}
      <section aria-labelledby="apuntes-h" className={styles.band}>
        <div className={styles.bandHead}>
          <div>
            <h2 id="apuntes-h" className={styles.bandTitle}>
              Capítulos guardados y apuntes
            </h2>
            <p className={styles.bandLead}>
              Todo lo que guardes o anotes al leer una guía aparece aquí para repasarlo antes de una
              entrevista.
            </p>
          </div>
          {snapshot.savedChapters.length > 0 ? (
            <Button variant="secondary" onClick={handleDownloadNotes}>
              Descargar apuntes (.md)
            </Button>
          ) : null}
        </div>

        {snapshot.savedChapters.length === 0 ? (
          <EmptyState
            title="Aún no tienes capítulos guardados"
            compact
            action={
              <ButtonLink href={ROUTES.industries} variant="secondary" arrow>
                Explorar guías de industria
              </ButtonLink>
            }
          >
            Cuando guardes un capítulo o escribas un apunte personal en cualquier guía, aparecerá
            aquí listo para exportar a Markdown.
          </EmptyState>
        ) : (
          <ul className={styles.notesList}>
            {snapshot.savedChapters.map((entry) => {
              const formattedDate = formatSavedDate(entry.updatedAt);
              return (
                <li key={entry.key} className={styles.noteCard}>
                  <div className={styles.noteTop}>
                    <div className={styles.noteHead}>
                      <h3 className={styles.noteTitle}>
                        <Link href={entry.href} className={styles.industryTitleLink}>
                          {entry.title}
                        </Link>
                      </h3>
                      <div className={styles.noteTags}>
                        {entry.bookmarked ? (
                          <Tag tone="accent" variant="outline">
                            Guardado
                          </Tag>
                        ) : null}
                        {entry.note ? (
                          <Tag tone="neutral" variant="outline">
                            Con apuntes
                          </Tag>
                        ) : null}
                        {formattedDate ? (
                          <span className={styles.noteDate}>{formattedDate}</span>
                        ) : null}
                      </div>
                    </div>
                    <Link href={entry.href} className={styles.inlineLink}>
                      Abrir capítulo <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                  {entry.note ? <p className={styles.noteBody}>{entry.note}</p> : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Band 5: Gym metrics & local data management */}
      <section aria-labelledby="gimnasio-datos-h" className={styles.band}>
        <div className={styles.bandHead}>
          <div>
            <h2 id="gimnasio-datos-h" className={styles.bandTitle}>
              Gimnasio y datos locales
            </h2>
            <p className={styles.bandLead}>
              Tu historial de ejercicios sin IA, banco de preguntas y simulacros con tu propia
              clave.
            </p>
          </div>
        </div>

        <ul className={styles.gymGrid}>
          <li className={styles.gymCard}>
            <span className={styles.gymEyebrow}>Cálculo mental</span>
            <p className={styles.gymFigure}>
              {snapshot.gym.mathTotalAttempted > 0
                ? `${snapshot.gym.mathTotalCorrect} / ${snapshot.gym.mathTotalAttempted}`
                : "Sin intentos"}
            </p>
            <p className={styles.gymDetail}>
              Mejor racha: {snapshot.gym.mathBestStreak}. Mejor sprint:{" "}
              {snapshot.gym.mathBestSprint}.
              {mathAccuracy !== null ? ` Precisión: ${mathAccuracy} %.` : ""}
            </p>
            <Link href={ROUTES.exercises} className={styles.inlineLink}>
              Abrir cálculo mental <span aria-hidden="true">→</span>
            </Link>
          </li>

          <li className={styles.gymCard}>
            <span className={styles.gymEyebrow}>Lectura de gráficos</span>
            <p className={styles.gymFigure}>{snapshot.gym.exhibitMastered} dominados</p>
            <p className={styles.gymDetail}>
              Rondas completadas: {snapshot.gym.exhibitRounds}. Tablas y gráficos de entrevista.
            </p>
            <Link href={ROUTES.exercises} className={styles.inlineLink}>
              Abrir Exhibit Drill <span aria-hidden="true">→</span>
            </Link>
          </li>

          <li className={styles.gymCard}>
            <span className={styles.gymEyebrow}>Tarjetas de repaso</span>
            <p className={styles.gymFigure}>{snapshot.gym.flashcardsMastered} dominadas</p>
            <p className={styles.gymDetail}>
              Tarjetas repasadas en total: {snapshot.gym.flashcardsReviewed}.
            </p>
            <Link href={ROUTES.exercises} className={styles.inlineLink}>
              Repasar tarjetas <span aria-hidden="true">→</span>
            </Link>
          </li>

          <li className={styles.gymCard}>
            <span className={styles.gymEyebrow}>Banco de preguntas</span>
            <p className={styles.gymFigure}>{snapshot.gym.questionsPracticed} ensayadas</p>
            <p className={styles.gymDetail}>
              Autoevaluaciones guardadas con la rúbrica de entrevistas.
            </p>
            <Link href={ROUTES.questionBank} className={styles.inlineLink}>
              Abrir banco de preguntas <span aria-hidden="true">→</span>
            </Link>
          </li>

          <li className={styles.gymCard}>
            <span className={styles.gymEyebrow}>Práctica con IA (BYOK)</span>
            <p className={styles.gymFigure}>
              {snapshot.gym.aiPracticeSessions}{" "}
              {snapshot.gym.aiPracticeSessions === 1 ? "sesión" : "sesiones"}
            </p>
            <p className={styles.gymDetail}>
              Solo se guarda la puntuación de la rúbrica, nunca tu clave ni la conversación.
            </p>
            <Link href={ROUTES.practiceAi} className={styles.inlineLink}>
              Abrir práctica con IA <span aria-hidden="true">→</span>
            </Link>
          </li>
        </ul>

        <div className={styles.dataPanel}>
          <div className={styles.dataCopy}>
            <h3 className={styles.dataTitle}>Tus datos en este navegador</h3>
            <p className={styles.dataText}>
              Puedes descargar una copia completa en JSON antes de cambiar de dispositivo o empezar
              de cero cuando termines un proceso.
            </p>
          </div>

          <div className={styles.dataActions}>
            <Button variant="secondary" onClick={handleDownloadBackup}>
              Descargar copia local (JSON)
            </Button>
            {!confirmingReset ? (
              <Button
                ref={resetTriggerRef}
                variant="ghost"
                onClick={() => setConfirmingReset(true)}
              >
                Reiniciar estudio local
              </Button>
            ) : null}
          </div>

          {confirmingReset ? (
            <div
              ref={confirmBoxRef}
              tabIndex={-1}
              className={styles.confirmBox}
              role="region"
              aria-label="Confirmar borrado local"
            >
              <p className={styles.confirmText}>
                Esto borrará tu plan, capítulos leídos, apuntes, tarjetas y resultados del gimnasio
                en este navegador. Esta acción no se puede deshacer.
              </p>
              <div className={styles.confirmActions}>
                <Button variant="danger" onClick={handleConfirmReset}>
                  Sí, borrar estudio local
                </Button>
                <Button variant="secondary" onClick={() => setConfirmingReset(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          ) : null}

          {statusMessage ? (
            <p role="status" className={styles.statusNote}>
              {statusMessage}
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
