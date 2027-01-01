"use client";

import {
  type ChangeEvent,
  type ReactNode,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDismissFocus, useReturnFocus } from "@/lib/a11y/focus";
import { INDUSTRY_META, industryHref, type IndustrySlug } from "../../../content/catalog-meta";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { Segmented, type SegmentedOption } from "@/components/ui/Segmented";
import { StatBar } from "@/components/ui/StatBar";
import { Tag } from "@/components/ui/Tag";
import { ROUTES } from "@/components/ui/site-data";
import { downloadBlobFile } from "@/lib/browser/download";
import {
  aggregateStudyState,
  buildPlanAutoSyncProgress,
  getStudyStorageFingerprint,
  type StudySnapshot,
} from "@/lib/study/aggregate";
import type { StudyBackupSummary, StudyDataBackup } from "@/lib/study/backup";
import {
  daysUntilInterview,
  deriveAutoCompletedTaskIds,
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
const MAX_BACKUP_FILE_BYTES = 2 * 1024 * 1024;

type PendingRestore = {
  fileName: string;
  backup: StudyDataBackup;
  summary: StudyBackupSummary;
};

type StatusFeedback = {
  tone: "info" | "error";
  text: string;
};

type StudyBackupModule = typeof import("@/lib/study/backup");

const HORIZON_OPTIONS: SegmentedOption<StudyHorizon>[] = HORIZONS.map((horizon) => ({
  value: horizon.id,
  label: horizon.shortLabel,
}));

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
    <div
      role="status"
      className={styles.stack}
      aria-busy="true"
      aria-label="Cargando tu espacio de estudio"
    >
      <div className={styles.skeletonStatBar} aria-hidden="true">
        {[0, 1, 2, 3].map((slot) => (
          <div key={slot} className={styles.skeletonStatCell} />
        ))}
      </div>
      <div className={`${styles.resumeCard} ${styles.skeletonBand}`} aria-hidden="true" />
      <span className="sr-only">Cargando tu espacio de estudio…</span>
    </div>
  );
}

export function StudyCockpit({
  industryPhotos,
}: {
  industryPhotos?: Partial<Record<IndustrySlug, ReactNode>>;
} = {}) {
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
  const [pendingRestore, setPendingRestore] = useState<PendingRestore | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<StatusFeedback | null>(null);
  const resetTriggerRef = useRef<HTMLButtonElement>(null);
  const confirmBoxRef = useRef<HTMLDivElement>(null);
  const restoreTriggerRef = useRef<HTMLButtonElement>(null);
  const restoreConfirmRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);
  const backupModuleRef = useRef<StudyBackupModule | null>(null);

  async function loadStudyBackupModule(): Promise<StudyBackupModule> {
    if (backupModuleRef.current) return backupModuleRef.current;
    const mod = await import("@/lib/study/backup");
    backupModuleRef.current = mod;
    return mod;
  }

  useReturnFocus(confirmingReset, resetTriggerRef, undefined, {
    initialFocusRef: confirmBoxRef,
  });
  useReturnFocus(Boolean(pendingRestore), restoreTriggerRef, undefined, {
    initialFocusRef: restoreConfirmRef,
  });

  const activeIndustry: IndustrySlug =
    industryOverride ?? queryIndustry ?? snapshot.plan?.industry ?? "consultoria";
  const activeHorizon: StudyHorizon = snapshot.plan?.horizon ?? "2-semanas";
  const activeDate: string = snapshot.plan?.interviewDate ?? "";

  const { markDismissed: markDateCleared } = useDismissFocus(Boolean(activeDate), dateInputRef);

  const autoSyncProgress = useMemo(() => buildPlanAutoSyncProgress(snapshot), [snapshot]);

  const autoCompletedTaskIds = useMemo(
    () => new Set(deriveAutoCompletedTaskIds(activeIndustry, activeHorizon, autoSyncProgress)),
    [activeIndustry, activeHorizon, autoSyncProgress],
  );
  const completedTaskIds = useMemo(() => {
    const merged = new Set(snapshot.plan?.completedTaskIds ?? []);
    for (const id of autoCompletedTaskIds) {
      merged.add(id);
    }
    return merged;
  }, [snapshot.plan, autoCompletedTaskIds]);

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

  async function handleDownloadNotes() {
    try {
      const { exportStudyNotesMarkdown } = await loadStudyBackupModule();
      const md = exportStudyNotesMarkdown();
      const today = toLocalIsoDate();
      downloadBlobFile(`path-apuntes-${today}.md`, md, "text/markdown;charset=utf-8");
      setStatusFeedback({ tone: "info", text: "Apuntes descargados en formato Markdown." });
    } catch {
      setStatusFeedback({
        tone: "error",
        text: "No se pudo cargar el módulo de exportación. Comprueba tu conexión e inténtalo de nuevo.",
      });
    }
  }

  async function handleDownloadBackup() {
    try {
      const { exportAllStudyData } = await loadStudyBackupModule();
      const data = exportAllStudyData();
      const today = toLocalIsoDate();
      downloadBlobFile(
        `path-estudio-${today}.json`,
        `${JSON.stringify(data, null, 2)}\n`,
        "application/json;charset=utf-8",
      );
      setStatusFeedback({ tone: "info", text: "Copia local descargada en JSON." });
    } catch {
      setStatusFeedback({
        tone: "error",
        text: "No se pudo cargar el módulo de copia local. Comprueba tu conexión e inténtalo de nuevo.",
      });
    }
  }

  async function handleRestoreFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.size > MAX_BACKUP_FILE_BYTES) {
      setPendingRestore(null);
      setStatusFeedback({
        tone: "error",
        text: "El archivo es demasiado grande para ser una copia local de Path. Elige tu archivo path-estudio-*.json.",
      });
      return;
    }

    let rawText: string;
    try {
      rawText = await file.text();
    } catch {
      setPendingRestore(null);
      setStatusFeedback({
        tone: "error",
        text: "No se pudo leer el archivo seleccionado. Inténtalo de nuevo con un JSON válido de Path.",
      });
      return;
    }

    let mod: StudyBackupModule;
    try {
      mod = await loadStudyBackupModule();
    } catch {
      setPendingRestore(null);
      setStatusFeedback({
        tone: "error",
        text: "No se pudo cargar el módulo de restauración. Comprueba tu conexión e inténtalo de nuevo.",
      });
      return;
    }

    const parsed = mod.parseStudyBackup(rawText);
    if (!parsed.ok) {
      setPendingRestore(null);
      setStatusFeedback({ tone: "error", text: parsed.error });
      return;
    }

    setConfirmingReset(false);
    setStatusFeedback(null);
    setPendingRestore({
      fileName: file.name,
      backup: parsed.backup,
      summary: parsed.summary,
    });
  }

  function applyRestore(mod: StudyBackupModule, backup: StudyDataBackup) {
    const result = mod.importAllStudyData(backup);
    if (!result.ok) {
      setPendingRestore(null);
      setStatusFeedback({ tone: "error", text: result.error });
      return;
    }
    setIndustryOverride(null);
    setPendingRestore(null);
    setStatusFeedback({
      tone: "info",
      text: "Copia restaurada. Tu progreso y tu plan ya están actualizados.",
    });
  }

  async function handleConfirmRestore() {
    if (!pendingRestore) return;
    if (backupModuleRef.current) {
      applyRestore(backupModuleRef.current, pendingRestore.backup);
      return;
    }
    try {
      const mod = await loadStudyBackupModule();
      applyRestore(mod, pendingRestore.backup);
    } catch {
      setStatusFeedback({
        tone: "error",
        text: "No se pudo cargar el módulo de restauración. Comprueba tu conexión e inténtalo de nuevo.",
      });
    }
  }

  function applyReset(mod: StudyBackupModule) {
    mod.resetAllStudyData();
    setIndustryOverride(null);
    setConfirmingReset(false);
    setPendingRestore(null);
    setStatusFeedback({
      tone: "info",
      text: "Se han borrado todos tus datos de estudio.",
    });
  }

  async function handleConfirmReset() {
    if (backupModuleRef.current) {
      applyReset(backupModuleRef.current);
      return;
    }
    try {
      const mod = await loadStudyBackupModule();
      applyReset(mod);
    } catch {
      setStatusFeedback({
        tone: "error",
        text: "No se pudo cargar el módulo de reinicio. Comprueba tu conexión e inténtalo de nuevo.",
      });
    }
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

        <StatBar
          label="Resumen de avance"
          items={[
            {
              label: "Capítulos leídos",
              value: (
                <>
                  {snapshot.totalChaptersRead}
                  <span className={styles.statDenom}> / {snapshot.totalChapters}</span>
                </>
              ),
              hint: "En las 7 guías de industria",
            },
            {
              label: "Simuladores hechos",
              value: (
                <>
                  {snapshot.simulatorsDone}
                  <span className={styles.statDenom}> / {snapshot.totalSimulators}</span>
                </>
              ),
              hint: "Un ejercicio guiado por sector",
            },
            {
              label: "Racha local",
              value: (
                <>
                  {snapshot.streakDays}
                  <span className={styles.statDenom}>
                    {" "}
                    {snapshot.streakDays === 1 ? "día" : "días"}
                  </span>
                </>
              ),
              hint: `${snapshot.activeLast7} ${snapshot.activeLast7 === 1 ? "día activo" : "días activos"} en los últimos 7`,
            },
            {
              label: "Repasos pendientes",
              value: snapshot.reviewQueueCount,
              hint:
                snapshot.reviewQueueCount === 0 ? "Todo al día" : "Conceptos, tarjetas y preguntas",
            },
          ]}
        />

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
                {INDUSTRY_META.map((industry) => (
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
                    ref={dateInputRef}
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
                      onClick={() => {
                        markDateCleared();
                        handleDateChange("");
                      }}
                    >
                      Quitar fecha
                    </button>
                  ) : null}
                </div>
                <p className={styles.controlHint}>Solo sirve para mostrar la cuenta atrás.</p>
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
                    const isAutoDone = autoCompletedTaskIds.has(task.id);
                    const checked = completedTaskIds.has(task.id);
                    const checkboxId = `plan-task-${task.id}`;
                    return (
                      <li
                        key={task.id}
                        className={`${styles.taskRow} ${checked ? styles.taskDone : ""}`}
                      >
                        <label
                          htmlFor={checkboxId}
                          className={`${styles.taskCheck} ${isAutoDone ? styles.taskCheckAuto : ""}`}
                        >
                          <input
                            id={checkboxId}
                            type="checkbox"
                            className={styles.checkbox}
                            checked={checked}
                            disabled={isAutoDone}
                            onChange={() => {
                              if (!isAutoDone) handleToggleTask(task.id);
                            }}
                          />
                          <span className={styles.taskContent}>
                            <span className={styles.taskTitleRow}>
                              <span className={styles.taskTitle}>{task.title}</span>
                              <Tag tone={checked ? "success" : "neutral"} variant="mono">
                                {TASK_KIND_LABELS[task.kind]}
                              </Tag>
                              {isAutoDone ? (
                                <Tag tone="success" variant="outline">
                                  Automático
                                </Tag>
                              ) : null}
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
                {industryPhotos?.[item.slug] ?? null}
                <div className={styles.industryTop}>
                  <h3 className={styles.industryTitle}>
                    <Link href={industryHref(item.slug)} className={styles.industryTitleLink}>
                      {item.title}
                    </Link>
                  </h3>
                  <span className={styles.readinessPct}>{item.readinessPct}%</span>
                </div>

                <div className={styles.industryBarWrap}>
                  <div className={styles.industryMetaRow}>
                    <span className={styles.industryCount}>
                      {item.readCount} de {item.totalCount} capítulos
                    </span>
                    {item.simulatorDone ? (
                      <Tag tone="success" variant="outline">
                        Simulador hecho
                      </Tag>
                    ) : null}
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
                      {formattedDate ? (
                        <span className={styles.noteDate}>{formattedDate}</span>
                      ) : null}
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

        <ul className={styles.gymList}>
          <li className={styles.gymRow}>
            <div className={styles.gymRowHead}>
              <h3 className={styles.gymRowTitle}>Ejercicios sin IA</h3>
            </div>
            <dl className={styles.gymMetrics}>
              <div className={styles.gymMetric}>
                <dt className={styles.gymEyebrow}>Cálculo mental</dt>
                <dd className={styles.gymFigure}>
                  {snapshot.gym.mathTotalAttempted > 0
                    ? `${snapshot.gym.mathTotalCorrect} / ${snapshot.gym.mathTotalAttempted}`
                    : "Sin intentos"}
                </dd>
                <dd className={styles.gymDetail}>
                  Mejor racha: {snapshot.gym.mathBestStreak}. Mejor contrarreloj:{" "}
                  {snapshot.gym.mathBestSprint}.
                  {mathAccuracy !== null ? ` Precisión: ${mathAccuracy} %.` : ""}
                </dd>
                {snapshot.gym.mathByCategory && snapshot.gym.mathByCategory.length > 0 ? (
                  <dd className={styles.mathCatWrap}>
                    <ul
                      className={styles.mathCatList}
                      aria-label="Desglose de cálculo mental por categoría"
                      data-testid="cockpit-math-categories"
                    >
                      {snapshot.gym.mathByCategory.map((cat) => {
                        const isWeakest =
                          snapshot.gym.mathWeakestCategory?.category === cat.category;
                        const paceText =
                          cat.avgPaceSec !== null
                            ? `${cat.avgPaceSec.toLocaleString("es-ES", {
                                minimumFractionDigits: 0,
                                maximumFractionDigits: 1,
                              })} s/preg.`
                            : null;
                        return (
                          <li
                            key={cat.category}
                            className={styles.mathCatItem}
                            data-weakest={isWeakest ? "true" : undefined}
                          >
                            <span className={styles.mathCatName}>
                              {cat.label}
                              {isWeakest ? (
                                <Tag tone="accent" variant="outline">
                                  A reforzar
                                </Tag>
                              ) : null}
                            </span>
                            <span className={styles.mathCatStat}>
                              {cat.accuracyPct} %{paceText ? ` (${paceText})` : ""}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </dd>
                ) : null}
                <dd className={styles.gymMetricAction}>
                  {snapshot.gym.mathWeakestCategory ? (
                    <Link
                      href={`${ROUTES.exercises}?categoria=${snapshot.gym.mathWeakestCategory.category}#gimnasio-h`}
                      className={styles.inlineLink}
                      data-testid="cockpit-math-weakest-link"
                    >
                      Reforzar {snapshot.gym.mathWeakestCategory.label}{" "}
                      <span aria-hidden="true">→</span>
                    </Link>
                  ) : null}
                  <Link href={`${ROUTES.exercises}#gimnasio-h`} className={styles.inlineLink}>
                    Abrir cálculo mental <span aria-hidden="true">→</span>
                  </Link>
                </dd>
              </div>

              <div className={styles.gymMetric}>
                <dt className={styles.gymEyebrow}>Lectura de gráficos</dt>
                <dd className={styles.gymFigure}>{snapshot.gym.exhibitMastered} dominados</dd>
                <dd className={styles.gymDetail}>
                  Rondas completadas: {snapshot.gym.exhibitRounds}. Tablas y gráficos de entrevista.
                </dd>
                <dd className={styles.gymMetricAction}>
                  <Link href={`${ROUTES.exercises}#exhibit-drill-h`} className={styles.inlineLink}>
                    Abrir lectura de gráficos <span aria-hidden="true">→</span>
                  </Link>
                </dd>
              </div>

              <div className={styles.gymMetric}>
                <dt className={styles.gymEyebrow}>Tarjetas de repaso</dt>
                <dd className={styles.gymFigure}>{snapshot.gym.flashcardsMastered} dominadas</dd>
                <dd className={styles.gymDetail}>
                  Tarjetas repasadas en total: {snapshot.gym.flashcardsReviewed}.
                </dd>
                <dd className={styles.gymMetricAction}>
                  <Link href={`${ROUTES.exercises}#flashcards-h`} className={styles.inlineLink}>
                    Repasar tarjetas <span aria-hidden="true">→</span>
                  </Link>
                </dd>
              </div>
            </dl>
          </li>

          <li className={styles.gymRow}>
            <div className={styles.gymToolRow}>
              <div className={styles.gymToolInfo}>
                <h3 className={styles.gymEyebrow}>Banco de preguntas</h3>
                <p className={styles.gymFigure}>{snapshot.gym.questionsPracticed} ensayadas</p>
                <p className={styles.gymDetail}>
                  Autoevaluaciones guardadas con la rúbrica de entrevistas.
                </p>
              </div>
              <Link href={ROUTES.questionBank} className={styles.inlineLink}>
                Abrir banco de preguntas <span aria-hidden="true">→</span>
              </Link>
            </div>
          </li>

          <li className={styles.gymRow}>
            <div className={styles.gymToolRow}>
              <div className={styles.gymToolInfo}>
                <h3 className={styles.gymEyebrow}>Práctica con IA (tu clave)</h3>
                <p className={styles.gymFigure}>
                  {snapshot.gym.aiPracticeSessions}{" "}
                  {snapshot.gym.aiPracticeSessions === 1 ? "sesión" : "sesiones"}
                </p>
                <p className={styles.gymDetail}>
                  Solo se guarda la puntuación de la rúbrica, nunca tu clave ni la conversación.
                </p>
              </div>
              <Link href={ROUTES.practiceAi} className={styles.inlineLink}>
                Abrir práctica con IA <span aria-hidden="true">→</span>
              </Link>
            </div>
          </li>
        </ul>

        <div className={styles.dataPanel}>
          <div className={styles.dataCopy}>
            <h3 className={styles.dataTitle}>Tus datos de estudio</h3>
            <p className={styles.dataText}>
              Descarga una copia completa en JSON antes de cambiar de dispositivo, restáurala cuando
              quieras o empieza de cero al terminar un proceso.
            </p>
          </div>

          <div className={styles.dataActions}>
            <Button variant="secondary" onClick={handleDownloadBackup}>
              Descargar copia (JSON)
            </Button>
            <Button
              ref={restoreTriggerRef}
              variant="secondary"
              onClick={() => {
                setConfirmingReset(false);
                fileInputRef.current?.click();
              }}
            >
              Restaurar copia (JSON)
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              tabIndex={-1}
              aria-hidden="true"
              className={styles.hiddenFileInput}
              onChange={handleRestoreFileChange}
            />
            {!confirmingReset ? (
              <Button
                ref={resetTriggerRef}
                variant="ghost"
                onClick={() => {
                  setPendingRestore(null);
                  setConfirmingReset(true);
                  void loadStudyBackupModule().catch(() => {});
                }}
              >
                Reiniciar estudio
              </Button>
            ) : null}
          </div>

          {pendingRestore ? (
            <div
              ref={restoreConfirmRef}
              tabIndex={-1}
              className={styles.restoreBox}
              role="region"
              aria-label="Confirmar restauración local"
            >
              <p className={styles.confirmText}>
                Vas a restaurar la copia <strong>{pendingRestore.fileName}</strong>. Esto sustituirá
                tu plan, capítulos leídos, apuntes y resultados actuales.
              </p>
              <dl className={styles.restoreSummary}>
                <div className={styles.restoreStat}>
                  <dt className={styles.restoreTerm}>Exportado</dt>
                  <dd className={styles.restoreValue}>
                    {formatSavedDate(pendingRestore.summary.exportedAt) ||
                      pendingRestore.summary.exportedAt.slice(0, 10)}
                  </dd>
                </div>
                <div className={styles.restoreStat}>
                  <dt className={styles.restoreTerm}>Capítulos leídos</dt>
                  <dd className={styles.restoreValue}>{pendingRestore.summary.chaptersRead}</dd>
                </div>
                <div className={styles.restoreStat}>
                  <dt className={styles.restoreTerm}>Simuladores</dt>
                  <dd className={styles.restoreValue}>{pendingRestore.summary.simulatorsDone}</dd>
                </div>
                <div className={styles.restoreStat}>
                  <dt className={styles.restoreTerm}>Guardados y apuntes</dt>
                  <dd className={styles.restoreValue}>{pendingRestore.summary.notesCount}</dd>
                </div>
              </dl>
              <div className={styles.confirmActions}>
                <Button variant="primary" onClick={handleConfirmRestore}>
                  Sí, restaurar copia
                </Button>
                <Button variant="secondary" onClick={() => setPendingRestore(null)}>
                  Cancelar
                </Button>
              </div>
            </div>
          ) : null}

          {confirmingReset ? (
            <div
              ref={confirmBoxRef}
              tabIndex={-1}
              className={styles.confirmBox}
              role="region"
              aria-label="Confirmar borrado local"
            >
              <p className={styles.confirmText}>
                Esto borrará tu plan, capítulos leídos, apuntes, tarjetas y resultados del gimnasio.
                Esta acción no se puede deshacer.
              </p>
              <div className={styles.confirmActions}>
                <Button variant="danger" onClick={handleConfirmReset}>
                  Sí, borrar estudio
                </Button>
                <Button variant="secondary" onClick={() => setConfirmingReset(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          ) : null}

          <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className={statusFeedback ? styles.statusWrap : "sr-only"}
          >
            {statusFeedback ? (
              <p
                className={statusFeedback.tone === "error" ? styles.statusError : styles.statusNote}
              >
                {statusFeedback.text}
              </p>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
