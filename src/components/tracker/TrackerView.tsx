"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { useSavedReviews } from "@/components/cv-review/useSavedReviews";
import { resolveDismissFallback, useDismissFocus, useReturnFocus } from "@/lib/a11y/focus";
import { buildCvReviewHref, buildSavedReviewHref } from "@/lib/cv-review/application-link";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { SearchField, SortSelect } from "@/components/ui/FilterBar";
import { announce } from "@/components/ui/LiveRegion";
import { Notice } from "@/components/ui/Notice";
import { usePageAction } from "@/components/ui/PageAction";
import { Segmented, type SegmentedOption } from "@/components/ui/Segmented";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatBar } from "@/components/ui/StatBar";
import { Tag } from "@/components/ui/Tag";
import {
  activeChecklistItem,
  groupByStage,
  localDate,
  toggleChecklistItem,
  upcomingSteps,
} from "@/lib/tracker/derive";
import {
  computeStats,
  deadlineStatus,
  filterApplications,
  sortApplications,
  TRACKER_SORT_LABELS,
  TRACKER_SORT_OPTIONS,
  type SectorFilter,
  type TrackerSort,
} from "@/lib/tracker/insights";
import { INDUSTRY_LABELS } from "@/lib/postings/types";
import {
  INDUSTRY_SLUGS,
  STAGES,
  STAGE_LABELS,
  type Application,
  type ApplicationDraft,
  type Stage,
} from "@/lib/tracker/types";
import { Icon } from "@/components/icons";
import type { CompanyRef } from "@/lib/companies/match";
import { ApplicationCard, applicationCardClass, formatDay } from "./ApplicationCard";
import { ApplicationForm } from "./ApplicationForm";
import CsvImportDialog from "./CsvImportDialog";
import { ExportBar } from "./ExportBar";
import { TrackerTable } from "./TrackerTable";
import { UndoBar } from "./UndoBar";
import styles from "./tracker.module.css";

/** Where the data lives and how to change it. Returns an error message, or null on success. */
export interface TrackerActions {
  add(draft: ApplicationDraft): Promise<string | null>;
  importBatch(drafts: ApplicationDraft[]): Promise<{ error: string | null; count: number }>;
  update(id: string, draft: ApplicationDraft): Promise<string | null>;
  move(id: string, stage: Stage, appliedOn?: string): Promise<string | null>;
  toggleStep(id: string, itemId: string): Promise<string | null>;
  remove(id: string): Promise<string | null>;
}

/** The editable part of an entry, to put it back after "Deshacer". */
function toDraft(a: Application): ApplicationDraft {
  return {
    firm: a.firm,
    industry: a.industry,
    role: a.role,
    stage: a.stage,
    applied_on: a.applied_on,
    next_step: a.next_step,
    next_step_on: a.next_step_on,
    checklist: a.checklist ?? [],
    url: a.url,
    notes: a.notes,
    contact_name: a.contact_name,
    contact_role: a.contact_role,
    contact_url_or_email: a.contact_url_or_email,
  };
}

type Panel = null | "new" | string;
type TrackerViewMode = "board" | "table";
const DRAG_TYPE = "text/x-path-application";
const VIEW_OPTIONS: SegmentedOption<TrackerViewMode>[] = [
  { value: "board", label: "Tablero" },
  { value: "table", label: "Tabla" },
];

export function TrackerView({
  items,
  actions,
  storageNote,
  persisted = true,
  banner,
  companies = [],
  containerRef,
  initialEditId,
}: {
  /** `null` while the browser has not loaded yet. */
  items: Application[] | null;
  actions: TrackerActions;
  /** Where entries are stored, said in plain words at the top. */
  storageNote: ReactNode;
  persisted?: boolean;
  banner?: ReactNode;
  /** Firms with a profile: logo, link and suggestions in the form. */
  companies?: readonly CompanyRef[];
  /** Optional ref to the tracker root container for parent banners to restore focus. */
  containerRef?: RefObject<HTMLDivElement | null>;
  /** Optional application ID from `?editar=` to open its edit panel once loaded. */
  initialEditId?: string;
}) {
  const [panel, setPanel] = useState<Panel>(() =>
    initialEditId && initialEditId !== "new" ? initialEditId : null,
  );
  const [importOpen, setImportOpen] = useState(false);
  const [importSummary, setImportSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sector, setSector] = useState<SectorFilter>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<TrackerSort>("created");
  const [view, setView] = useState<TrackerViewMode>("board");
  const savedReviews = useSavedReviews();
  const savedReviewAppIds = useMemo(
    () => new Set(savedReviews.flatMap((r) => (r.applicationId ? [r.applicationId] : []))),
    [savedReviews],
  );
  // The moved card remounts in its new column, so focus falls to <body>: put it back on its select.
  const focusId = useRef<string | null>(null);
  const searchAnnounceTimer = useRef<number | null>(null);
  const [dragOver, setDragOver] = useState<Stage | null>(null);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [deleted, setDeleted] = useState<Application | null>(null);
  const undoButtonRef = useRef<HTMLButtonElement>(null);
  const deletingFocusUndoRef = useRef(false);
  const returnFocusOnUndoCloseRef = useRef(false);
  const dismissUndo = useCallback(() => {
    returnFocusOnUndoCloseRef.current = true;
    setDeleted(null);
  }, []);
  // After a form closes or deletes, return focus to its opener or the tracker root container.
  const internalRootRef = useRef<HTMLDivElement>(null);
  const rootRef = containerRef ?? internalRootRef;
  const filterBarRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const importOpenerRef = useRef<HTMLElement | null>(null);

  const openImporter = useCallback((opener?: HTMLElement | null) => {
    importOpenerRef.current =
      opener ??
      (typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null);
    setImportSummary(null);
    setImportOpen(true);
  }, []);

  useReturnFocus(importOpen, importOpenerRef, rootRef, { preventScroll: true });

  const openPanel = useCallback((next: Panel, opener?: HTMLElement | null) => {
    openerRef.current =
      opener ??
      (typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null);
    deletingFocusUndoRef.current = false;
    if (next !== null) {
      returnFocusOnUndoCloseRef.current = false;
      setDeleted(null);
    }
    setPanel(next);
  }, []);

  const editing = panel && panel !== "new" && items ? items.find((a) => a.id === panel) : undefined;
  const isFormOpen = Boolean(items && (panel === "new" || editing));
  useReturnFocus(isFormOpen, openerRef, rootRef, {
    preventScroll: true,
    shouldReturnFocus: () => {
      if (deletingFocusUndoRef.current) {
        deletingFocusUndoRef.current = false;
        return false;
      }
      return true;
    },
  });
  useReturnFocus(Boolean(deleted), rootRef, rootRef, {
    initialFocusRef: undoButtonRef,
    preventScroll: true,
    shouldReturnFocus: () => {
      if (!returnFocusOnUndoCloseRef.current) return false;
      returnFocusOnUndoCloseRef.current = false;
      return true;
    },
  });

  useEffect(() => {
    return () => {
      if (searchAnnounceTimer.current !== null) {
        window.clearTimeout(searchAnnounceTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!focusId.current) return;
    const select = document.querySelector<HTMLSelectElement>(
      `[data-app-id="${focusId.current}"] select`,
    );
    if (!select) return;
    select.focus();
    focusId.current = null;
  }, [items]);
  // On phones the add button is the page's sticky action (PageActionSlot in the page).
  usePageAction(
    "primary",
    items && items.length > 0
      ? {
          label: "Añadir candidatura",
          onAction: () => openPanel("new"),
          disabled: panel === "new",
        }
      : null,
  );

  const filtered = items ? filterApplications(items, { sector, query }) : [];
  const isFilteredEmpty = Boolean(items && items.length > 0 && filtered.length === 0);
  const { markDismissed: markFiltersCleared } = useDismissFocus(isFilteredEmpty, undefined, {
    getFallback: () =>
      resolveDismissFallback({
        root: filterBarRef.current,
        selectors: [
          'input:not([disabled]):not([type="hidden"]), select:not([disabled]), button:not([disabled])',
        ],
        includeHeadingFallback: false,
      }) ?? rootRef.current,
  });

  if (items === null) {
    // Server render and first client frame. The box has the height of the empty state (what a new
    // visitor sees next), so the footer does not jump when the browser data arrives; the note is
    // plain props, so it is real text in the HTML.
    return (
      <div className={styles.tracker}>
        <p className={styles.note}>{storageNote}</p>
        <div className={styles.loading} role="status">
          <span className="sr-only">Cargando tus candidaturas…</span>
          <Skeleton width="3rem" height="3rem" />
          <Skeleton width="min(16rem, 70%)" height="1.4rem" />
          <Skeleton lines={3} />
        </div>
      </div>
    );
  }

  const today = localDate();
  const visible = sortApplications(filtered, sort);
  const grouped = groupByStage(visible);
  const upcoming = upcomingSteps(items, today);
  const stats = computeStats(items);
  const hasActiveFilters = sector !== "all" || query.trim() !== "";

  function cancelSearchAnnouncement() {
    if (searchAnnounceTimer.current !== null) {
      window.clearTimeout(searchAnnounceTimer.current);
      searchAnnounceTimer.current = null;
    }
  }

  function clearFilters() {
    markFiltersCleared();
    cancelSearchAnnouncement();
    setSector("all");
    setQuery("");
    announce(
      `Filtros quitados. Mostrando todas las candidaturas (${items?.length ?? 0}).`,
      "polite",
    );
  }

  function handleSearchChange(next: string) {
    setQuery(next);
    cancelSearchAnnouncement();
    const list = items ?? [];
    const nextVisible = filterApplications(list, { sector, query: next });
    searchAnnounceTimer.current = window.setTimeout(() => {
      searchAnnounceTimer.current = null;
      if (next.trim() === "") {
        announce(
          nextVisible.length === 0
            ? "Búsqueda borrada. Ninguna candidatura coincide con el filtro activo."
            : `Búsqueda borrada. Mostrando ${nextVisible.length} de ${list.length} ${list.length === 1 ? "candidatura" : "candidaturas"}.`,
          "polite",
        );
      } else {
        announce(
          nextVisible.length === 0
            ? "Ninguna candidatura coincide con tu búsqueda."
            : `${nextVisible.length} de ${list.length} ${list.length === 1 ? "candidatura" : "candidaturas"} coinciden con tu búsqueda.`,
          "polite",
        );
      }
    }, 250);
  }

  async function run(job: Promise<string | null>) {
    const message = await job;
    setError(message);
    return message;
  }

  /** One path for the select, the keyboard and the pointer drag, so all three announce the move. */
  async function moveTo(a: Application, stage: Stage) {
    if (a.stage === stage) return;
    focusId.current = a.id;
    const appliedOn = stage === "enviada" && a.applied_on === null ? today : undefined;
    const message = await run(actions.move(a.id, stage, appliedOn));
    if (message) {
      focusId.current = null;
      return;
    }
    announce(
      appliedOn
        ? `${a.firm} movida a ${STAGE_LABELS[stage]}. Hemos guardado hoy como tu fecha de envío.`
        : `${a.firm} movida a ${STAGE_LABELS[stage]}.`,
      "polite",
    );
  }

  async function handleToggleStep(a: Application, itemId: string) {
    const key = `${a.id}:${itemId}`;
    if (togglingKey === key) return;
    const preview = toggleChecklistItem(a.checklist ?? [], itemId);
    if (!preview.toggled) return;
    setTogglingKey(key);
    try {
      const message = await run(actions.toggleStep(a.id, itemId));
      if (message) return;
      cancelSearchAnnouncement();
      if (preview.toggled.done) {
        const nextActive = activeChecklistItem(preview.checklist);
        announce(
          nextActive
            ? `Paso «${preview.toggled.text}» completado en ${a.firm}. Siguiente paso: ${nextActive.text}.`
            : `Paso «${preview.toggled.text}» completado en ${a.firm}. Todos los pasos completados.`,
          "polite",
        );
      } else {
        announce(`Paso «${preview.toggled.text}» marcado como pendiente en ${a.firm}.`, "polite");
      }
    } finally {
      setTogglingKey((cur) => (cur === key ? null : cur));
    }
  }

  function onDragStart(e: DragEvent, a: Application) {
    e.dataTransfer.setData(DRAG_TYPE, a.id);
    e.dataTransfer.effectAllowed = "move";
  }
  function onDrop(e: DragEvent, stage: Stage) {
    e.preventDefault();
    setDragOver(null);
    const id = e.dataTransfer.getData(DRAG_TYPE);
    const a = items?.find((x) => x.id === id);
    if (a) void moveTo(a, stage);
  }

  const form =
    panel === "new" || editing ? (
      <ApplicationForm
        key={panel}
        initial={editing ?? null}
        companies={companies}
        onCancel={() => setPanel(null)}
        onSubmit={async (draft) => {
          const message = await run(
            editing ? actions.update(editing.id, draft) : actions.add(draft),
          );
          if (!message) setPanel(null);
          return message;
        }}
        onDelete={
          editing
            ? async () => {
                const gone = editing;
                deletingFocusUndoRef.current = true;
                try {
                  if (await run(actions.remove(gone.id))) {
                    deletingFocusUndoRef.current = false;
                    return;
                  }
                } catch (err) {
                  deletingFocusUndoRef.current = false;
                  throw err;
                }
                setPanel(null);
                setDeleted(gone);
                requestAnimationFrame(() => {
                  rootRef.current?.scrollIntoView({ block: "start" });
                });
              }
            : undefined
        }
      />
    ) : null;

  return (
    <div className={styles.tracker} ref={rootRef} tabIndex={-1}>
      <UndoBar
        message={deleted ? `Has eliminado ${deleted.firm}.` : null}
        undoRef={undoButtonRef}
        onDismiss={dismissUndo}
        onUndo={() => {
          const gone = deleted;
          returnFocusOnUndoCloseRef.current = true;
          setDeleted(null);
          if (gone) void run(actions.add(toDraft(gone)));
        }}
      />
      <p className={styles.note}>{storageNote}</p>
      {!persisted ? (
        <Notice tone="alert">
          Tu navegador no deja guardar datos: las candidaturas se perderán al cerrar o recargar la
          página.
        </Notice>
      ) : null}
      {banner}
      {error ? <Notice tone="alert">{error}</Notice> : null}
      {importSummary ? <Notice tone="status">{importSummary}</Notice> : null}

      {items.length === 0 && !form ? (
        <EmptyState
          headingLevel="h2"
          title="Aún no has añadido ninguna candidatura"
          action={
            <>
              <Button onClick={(e) => openPanel("new", e.currentTarget)}>Añadir la primera</Button>
              <Button variant="secondary" onClick={(e) => openImporter(e.currentTarget)}>
                Importar desde CSV
              </Button>
            </>
          }
        >
          Apunta a qué empresas te presentas y en qué fase está cada una. Así ves de un vistazo qué
          toca hacer esta semana.
        </EmptyState>
      ) : (
        <>
          {items.length > 0 ? (
            <div className={styles.overview}>
              <StatBar
                label="Resumen"
                items={[
                  { label: "Total", value: stats.total, testId: "stat-total" },
                  { label: "En proceso", value: stats.inProgress, testId: "stat-progress" },
                  {
                    label: "Tasa de respuesta",
                    value: stats.responseRate === null ? "Sin datos" : `${stats.responseRate}%`,
                    testId: "stat-rate",
                  },
                ]}
              />
              {upcoming.length > 0 ? (
                <section className={styles.upcoming} aria-labelledby="tracker-upcoming">
                  <h2 id="tracker-upcoming" className={styles.upcomingTitle}>
                    Próximos 14 días
                  </h2>
                  <ul className={styles.upcomingList}>
                    {upcoming.map((a) => {
                      const isOverdue = deadlineStatus(a, today) === "overdue";
                      return (
                        <li key={a.id} className={styles.upcomingItem}>
                          <button
                            type="button"
                            className={styles.upcomingButton}
                            onClick={(e) => openPanel(a.id, e.currentTarget)}
                          >
                            <time
                              dateTime={a.next_step_on!}
                              className={`${styles.date} ${isOverdue ? styles.dateOverdue : ""}`}
                            >
                              {formatDay(a.next_step_on!)}
                            </time>
                            <span className={styles.upcomingBody}>
                              <span className={styles.upcomingMeta}>
                                <strong>{a.firm}</strong>
                                {isOverdue ? <Tag tone="danger">Vencido</Tag> : null}
                              </span>
                              <span className={styles.upcomingStep}>
                                {a.next_step ?? "Próximo paso"}
                              </span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ) : null}
            </div>
          ) : null}

          {items.length > 0 ? (
            <div className={styles.bar}>
              <div className={styles.filter} ref={filterBarRef}>
                <div className={styles.searchWrap}>
                  <SearchField
                    label="Buscar candidaturas"
                    hideLabel={false}
                    value={query}
                    onChange={handleSearchChange}
                    placeholder="Empresa, puesto, contacto, paso o notas…"
                  />
                </div>
                <SortSelect
                  label="Filtrar por sector"
                  value={sector}
                  onChange={(v) => {
                    cancelSearchAnnouncement();
                    const next = v as SectorFilter;
                    setSector(next);
                    const nextVisible = filterApplications(items, { sector: next, query });
                    if (next === "all") {
                      announce(
                        query.trim()
                          ? `${nextVisible.length} de ${items.length} ${items.length === 1 ? "candidatura" : "candidaturas"} coinciden con tu búsqueda.`
                          : `Mostrando todas las candidaturas (${items.length}).`,
                        "polite",
                      );
                    } else {
                      const sectorLabel = next === "none" ? "Sin sector" : INDUSTRY_LABELS[next];
                      announce(
                        nextVisible.length === 0
                          ? `Ninguna candidatura en ${sectorLabel}.`
                          : `${nextVisible.length} de ${items.length} ${items.length === 1 ? "candidatura" : "candidaturas"} en ${sectorLabel}.`,
                        "polite",
                      );
                    }
                  }}
                  options={[
                    { value: "all", label: "Todos" },
                    ...INDUSTRY_SLUGS.map((slug) => ({
                      value: slug,
                      label: INDUSTRY_LABELS[slug],
                    })),
                    { value: "none", label: "Sin sector" },
                  ]}
                />
                <SortSelect
                  label="Ordenar por"
                  value={sort}
                  onChange={(v) => {
                    const next = v as TrackerSort;
                    setSort(next);
                    announce(`Candidaturas ordenadas por ${TRACKER_SORT_LABELS[next]}.`, "polite");
                  }}
                  options={TRACKER_SORT_OPTIONS}
                />
                <div className={styles.viewControl}>
                  <span className={styles.controlLabel} aria-hidden="true">
                    Vista
                  </span>
                  <Segmented
                    label="Vista"
                    options={VIEW_OPTIONS}
                    value={view}
                    onChange={(next) => {
                      setView(next);
                      announce(
                        next === "table"
                          ? "Vista de tabla activada."
                          : "Vista de tablero activada.",
                        "polite",
                      );
                    }}
                  />
                </div>
                {hasActiveFilters ? (
                  <span className={styles.filterCount}>
                    {visible.length} de {items.length}
                  </span>
                ) : null}
              </div>
              <div className={styles.barActions}>
                <span className={styles.addInline}>
                  <Button
                    onClick={(e) => openPanel("new", e.currentTarget)}
                    disabled={panel === "new"}
                  >
                    Añadir candidatura
                  </Button>
                </span>
                <ExportBar items={items} onImport={(opener) => openImporter(opener)} />
              </div>
            </div>
          ) : null}

          {form}

          {items.length > 0 && visible.length === 0 ? (
            <EmptyState
              headingLevel="h2"
              title="Ninguna candidatura coincide con tus filtros"
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Quitar filtros
                </Button>
              }
            >
              Prueba con otra búsqueda o quita los filtros activos para ver todas tus candidaturas.
            </EmptyState>
          ) : view === "table" ? (
            <TrackerTable
              items={visible}
              today={today}
              companies={companies}
              savedReviewAppIds={savedReviewAppIds}
              onMove={(a, stage) => void moveTo(a, stage)}
              onEdit={(id, opener) => openPanel(id, opener)}
              onToggleStep={(a, itemId) => void handleToggleStep(a, itemId)}
              togglingKey={togglingKey}
            />
          ) : (
            <div
              className={styles.board}
              tabIndex={0}
              role="region"
              aria-label="Tablero de candidaturas por fase"
            >
              {STAGES.map(({ slug, label }) => {
                const column = grouped[slug];
                return (
                  <section
                    key={slug}
                    className={`${styles.column} ${column.length === 0 ? styles.columnEmpty : styles.columnFilled} ${
                      dragOver === slug ? styles.dropTarget : ""
                    }`}
                    aria-labelledby={`stage-${slug}`}
                    onDragOver={(e) => {
                      if (e.dataTransfer.types.includes(DRAG_TYPE)) {
                        e.preventDefault();
                        setDragOver(slug);
                      }
                    }}
                    onDragLeave={() => setDragOver((cur) => (cur === slug ? null : cur))}
                    onDrop={(e) => onDrop(e, slug)}
                  >
                    <h2 id={`stage-${slug}`} className={styles.columnTitle}>
                      {label} <span className={styles.count}>{column.length}</span>
                    </h2>
                    {column.length === 0 ? <p className={styles.empty}>Nada aquí</p> : null}
                    <ul className={styles.cards}>
                      {column.map((a) => {
                        const deadline = deadlineStatus(a, today);
                        return (
                          <li
                            key={a.id}
                            className={`${applicationCardClass} ${styles.item}`}
                            data-testid="application"
                            data-app-id={a.id}
                            draggable
                            onDragStart={(e) => onDragStart(e, a)}
                          >
                            <ApplicationCard
                              application={a}
                              companies={companies}
                              deadline={deadline}
                              onToggleStep={(itemId) => void handleToggleStep(a, itemId)}
                              togglingStepId={
                                togglingKey?.startsWith(`${a.id}:`)
                                  ? togglingKey.slice(a.id.length + 1)
                                  : null
                              }
                              actions={
                                <>
                                  <label className={styles.stageLabel}>
                                    <span className="sr-only">Fase de {a.firm}</span>
                                    <select
                                      className={styles.select}
                                      value={a.stage}
                                      onChange={(e) => void moveTo(a, e.target.value as Stage)}
                                    >
                                      {STAGES.map((s) => (
                                        <option key={s.slug} value={s.slug}>
                                          {STAGE_LABELS[s.slug]}
                                        </option>
                                      ))}
                                    </select>
                                  </label>
                                  <button
                                    type="button"
                                    className={styles.edit}
                                    onClick={(e) => openPanel(a.id, e.currentTarget)}
                                    aria-label={`Editar ${a.firm}`}
                                  >
                                    <Icon name="pen" size={18} />
                                  </button>
                                  <div className={styles.cvActions}>
                                    <Link
                                      href={buildCvReviewHref(a)}
                                      className={styles.cvLink}
                                      aria-label={`Revisar CV para ${a.firm}`}
                                    >
                                      <Icon name="cv" size={14} />
                                      <span>Revisar CV</span>
                                    </Link>
                                    {savedReviewAppIds.has(a.id) ? (
                                      <Link
                                        href={buildSavedReviewHref(a.id)}
                                        className={styles.reviewBadge}
                                        aria-label={`Ver revisión de CV para ${a.firm}`}
                                      >
                                        <Icon name="check" size={14} />
                                        <span>Ver revisión</span>
                                      </Link>
                                    ) : null}
                                  </div>
                                </>
                              }
                            />
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}
      {importOpen ? (
        <CsvImportDialog
          open={importOpen}
          onClose={() => setImportOpen(false)}
          existingItems={items}
          onImport={async (drafts, summaryMessage) => {
            const result = await actions.importBatch(drafts);
            if (result.error) {
              return result;
            }
            setError(null);
            setImportSummary(summaryMessage);
            return result;
          }}
        />
      ) : null}
    </div>
  );
}
