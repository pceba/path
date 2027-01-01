"use client";

import Link from "next/link";
import { createContext, Suspense, use, useMemo, useState, useSyncExternalStore } from "react";
import { CompanyLogo } from "@/components/companies/CompanyLogo";
import { Icon } from "@/components/icons";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar, FilterGroup } from "@/components/ui/FilterBar";
import { announce } from "@/components/ui/LiveRegion";
import { Tag } from "@/components/ui/Tag";
import { toast } from "@/components/ui/Toast";
import { useFilterParams } from "@/components/ui/useFilterParams";
import { TrackedStatus } from "@/components/tracker/TrackedStatus";
import { useTrackedRefs } from "@/components/tracker/useTrackedRefs";
import { downloadBlobFile } from "@/lib/browser/download";
import { buildIcs, buildProgrammesIcs } from "@/lib/calendar/ics";
import {
  formatDate,
  groupByMonth,
  MONTHS_ES,
  statusLabel,
  statusOf,
  todayIso,
} from "@/lib/calendar/status";
import { addProgrammeToTracker } from "@/lib/calendar/tracker";
import { PROGRAMME_LABELS, type Programme, type Status } from "@/lib/calendar/types";
import {
  getWatchlistServerSnapshot,
  getWatchlistSnapshot,
  programmeKey,
  subscribeWatchlist,
  toggleWatched,
} from "@/lib/calendar/watchlist";
import { matchCompany, type CompanyRef } from "@/lib/companies/match";
import { programmeToTrackedRef } from "@/lib/tracker/tracked-refs";
import type { Stage } from "@/lib/tracker/types";
import { getIndustryMeta, INDUSTRY_META, type IndustrySlug } from "../../../content/catalog-meta";
import styles from "./calendar.module.css";

const TONE: Record<Status, "success" | "accent" | "muted" | "neutral"> = {
  open: "success",
  soon: "accent",
  closed: "muted",
  nodates: "neutral",
};

/** Firms with a profile, given by the page so their text never ships to the browser. */
const Companies = createContext<readonly CompanyRef[]>([]);

const noop = () => () => {};

function downloadIcs(p: Programme) {
  const ics = buildIcs(p);
  if (!ics) return;
  downloadBlobFile(
    `${p.firm.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${p.programme}.ics`,
    ics,
    "text/calendar;charset=utf-8",
  );
}

function downloadIndustryIcs(
  rows: readonly Programme[],
  industrySlug: IndustrySlug | null,
  industryTitle: string | null,
) {
  const ics = buildProgrammesIcs(rows, { label: industryTitle ?? undefined });
  if (!ics) return;
  downloadBlobFile(
    `path-plazos-${industrySlug ?? "todas"}.ics`,
    ics,
    "text/calendar;charset=utf-8",
  );
  toast(
    industryTitle
      ? `Calendario de ${industryTitle} descargado.`
      : "Calendario con todos los plazos publicados descargado.",
  );
}

function WatchButton({
  p,
  watched,
  onToggle,
}: {
  p: Programme;
  watched: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className={styles.watchBtn}
      data-watched={watched ? "true" : undefined}
      onClick={onToggle}
    >
      <Icon name={watched ? "check" : "bookmark"} size={18} className={styles.watchIcon} />
      {watched ? "Siguiendo" : "Seguir programa"}
      <span className="sr-only">
        {" "}
        ({p.firm}, {PROGRAMME_LABELS[p.programme]})
      </span>
    </button>
  );
}

/** Logo and name of the firm, linked to its profile when there is one. */
function Firm({ p, heading: Heading }: { p: Programme; heading: "h3" | "h4" }) {
  const company = matchCompany(p.firm, use(Companies));
  return (
    <div className={styles.firmHead}>
      <CompanyLogo name={p.firm} logo={company?.logo ?? null} />
      <div>
        <Heading className={styles.firm}>
          {company ? (
            <Link href={`/empresas/${company.slug}`} prefetch={false} className={styles.firmLink}>
              {p.firm}
            </Link>
          ) : (
            p.firm
          )}
        </Heading>
        <p className={styles.programme}>{PROGRAMME_LABELS[p.programme]}</p>
      </div>
    </div>
  );
}

function formatDateRange(p: Pick<Programme, "opens" | "closes">): string {
  const opens = p.opens ? `Abre el ${formatDate(p.opens)}` : "Apertura sin fecha";
  const closes = p.closes ? `cierra el ${formatDate(p.closes)}` : "cierre sin fecha";
  return `${opens}, ${closes}`;
}

type RowActionProps = {
  p: Programme;
  watched: boolean;
  adding: boolean;
  trackedStage?: Stage;
  onToggleWatch: () => void;
  onAddToTracker: () => void;
};

function ProgrammeActions({
  p,
  watched,
  adding,
  trackedStage,
  onToggleWatch,
  onAddToTracker,
  addVariant,
  includeAddFirmSrOnly = false,
  showCalendarButton = false,
  showCheckedAt = false,
}: RowActionProps & {
  addVariant: "secondary" | "ghost";
  includeAddFirmSrOnly?: boolean;
  showCalendarButton?: boolean;
  showCheckedAt?: boolean;
}) {
  return (
    <div className={styles.actions}>
      <WatchButton p={p} watched={watched} onToggle={onToggleWatch} />
      {trackedStage ? (
        <TrackedStatus
          stage={trackedStage}
          contextLabel={`${p.firm}, ${PROGRAMME_LABELS[p.programme]}`}
        />
      ) : (
        <Button variant={addVariant} disabled={adding} onClick={onAddToTracker}>
          Añadir a candidaturas
          {includeAddFirmSrOnly ? <span className="sr-only"> ({p.firm})</span> : null}
        </Button>
      )}
      {showCalendarButton ? (
        <Button variant="ghost" onClick={() => downloadIcs(p)}>
          Añadir al calendario
        </Button>
      ) : null}
      <a className={styles.source} href={p.source_url} target="_blank" rel="noopener noreferrer">
        Web oficial
        <span className="sr-only"> de {p.firm} (se abre en una pestaña nueva)</span>
      </a>
      {showCheckedAt ? (
        <p className={styles.cardChecked}>Comprobado el {formatDate(p.checked_at)}.</p>
      ) : null}
    </div>
  );
}

function Row({
  status,
  heading = "h3",
  ...actionProps
}: RowActionProps & {
  status: Status;
  heading?: "h3" | "h4";
}) {
  const { p } = actionProps;
  const dated = p.opens !== null || p.closes !== null;
  return (
    <li className={styles.card}>
      <div className={styles.cardHead}>
        <Firm p={p} heading={heading} />
        <Tag tone={TONE[status]}>{statusLabel(status)}</Tag>
      </div>
      <div className={styles.cardBody}>
        <p className={styles.dates}>
          {dated ? formatDateRange(p) : "Fechas aún no publicadas: mira la web oficial"}
        </p>
        <p className={styles.note}>{p.status_note}</p>
      </div>
      <ProgrammeActions
        {...actionProps}
        addVariant="secondary"
        showCalendarButton={dated}
        showCheckedAt
      />
    </li>
  );
}

function DatedRowList({
  rows,
  className,
  heading = "h3",
  statusFor,
  watchedSet,
  addingKeys,
  getProgrammeStage,
  onToggleWatch,
  onAddToTracker,
}: {
  rows: readonly Programme[];
  className?: string;
  heading?: "h3" | "h4";
  statusFor: (p: Programme) => Status;
  watchedSet: ReadonlySet<string>;
  addingKeys: ReadonlySet<string>;
  getProgrammeStage: (p: Programme) => Stage | undefined;
  onToggleWatch: (p: Programme) => void;
  onAddToTracker: (p: Programme) => void;
}) {
  return (
    <ul className={className}>
      {rows.map((p) => (
        <Row
          key={`${p.firm}-${p.programme}`}
          p={p}
          status={statusFor(p)}
          watched={watchedSet.has(programmeKey(p))}
          adding={addingKeys.has(programmeKey(p))}
          trackedStage={getProgrammeStage(p)}
          onToggleWatch={() => onToggleWatch(p)}
          onAddToTracker={() => onAddToTracker(p)}
          heading={heading}
        />
      ))}
    </ul>
  );
}

/**
 * Programme without published dates: name, kind, the official page. No "Sin fechas" tag and no
 * disabled calendar button: the single notice above says it once.
 */
function CompactRow(actionProps: RowActionProps) {
  const { p } = actionProps;
  return (
    <li className={styles.card}>
      <div className={styles.cardHead}>
        <Firm p={p} heading="h4" />
      </div>
      <div className={styles.cardBody}>
        <p className={styles.note}>{p.status_note}</p>
      </div>
      <ProgrammeActions {...actionProps} addVariant="ghost" includeAddFirmSrOnly />
    </li>
  );
}

/** Position of an ISO date inside the 12-month window as a 1-based month column. */
function column(iso: string, start: { y: number; m: number }): number {
  const [y, m] = iso.split("-").map(Number);
  return (y! - start.y) * 12 + (m! - 1 - start.m) + 1;
}

function Timeline({ rows, today }: { rows: Programme[]; today: string }) {
  const [ty, tm] = today.split("-").map(Number);
  const start = { y: ty!, m: tm! - 1 };
  const months = Array.from({ length: 12 }, (_, i) => {
    const idx = start.m + i;
    return { label: MONTHS_ES[idx % 12]!.slice(0, 3), year: start.y + Math.floor(idx / 12) };
  });
  return (
    <div
      className={styles.timeline}
      role="table"
      aria-label="Calendario de 12 meses"
      aria-colcount={13}
    >
      <div className={styles.tlHead} role="row">
        <span role="columnheader">Programa</span>
        {months.map((m) => (
          <span key={`${m.year}-${m.label}`} role="columnheader" className={styles.tlMonth}>
            {m.label}
          </span>
        ))}
      </div>
      {rows.map((p) => {
        const a = Math.max(1, column((p.opens ?? p.closes)!, start));
        const b = Math.min(12, column((p.closes ?? p.opens)!, start));
        const visible = b >= 1 && a <= 12 && a <= b;
        const dateRange = formatDateRange(p);
        return (
          <div key={`${p.firm}-${p.programme}`} className={styles.tlRow} role="row">
            <span role="rowheader" className={styles.tlLabel}>
              {p.firm} ({PROGRAMME_LABELS[p.programme]})
            </span>
            <span role="cell" aria-colspan={12} className={styles.tlTrack}>
              {visible ? (
                <span
                  className={styles.bar}
                  style={{ gridColumn: `${a} / ${b + 1}` }}
                  title={dateRange}
                >
                  <span className="sr-only">{dateRange}</span>
                </span>
              ) : (
                <span className={styles.outside}>Fuera de los próximos 12 meses</span>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** The view is controlled: the URL connector below (or a no-op before hydration) owns the filter. */
function CalendarBody({
  programmes,
  industry,
  onIndustry,
  todayOverride,
}: {
  programmes: Programme[];
  industry: IndustrySlug | null;
  onIndustry: (slug: IndustrySlug | null) => void;
  todayOverride?: string;
}) {
  const clientToday = useSyncExternalStore(
    noop,
    () => todayIso(),
    () => null,
  );
  const today = todayOverride ?? clientToday;
  const watchedKeys = useSyncExternalStore(
    subscribeWatchlist,
    getWatchlistSnapshot,
    getWatchlistServerSnapshot,
  );
  const [onlyWatched, setOnlyWatched] = useState(false);
  const [addingKeys, setAddingKeys] = useState<ReadonlySet<string>>(() => new Set());
  const tracked = useTrackedRefs();

  const watchedSet = useMemo(() => new Set(watchedKeys), [watchedKeys]);
  const watchedCount = useMemo(
    () => programmes.filter((p) => watchedSet.has(programmeKey(p))).length,
    [programmes, watchedSet],
  );
  const effectiveOnlyWatched = onlyWatched && watchedCount > 0;

  const announceSelection = (nextIndustry: IndustrySlug | null, nextOnlyWatched: boolean) => {
    const nextRows = programmes.filter(
      (p) =>
        (nextIndustry === null || p.industry === nextIndustry) &&
        (!nextOnlyWatched || watchedSet.has(programmeKey(p))),
    );
    const label = nextIndustry ? (getIndustryMeta(nextIndustry)?.title ?? null) : null;
    if (nextRows.length === 0) {
      announce(
        nextOnlyWatched
          ? label
            ? `Ningún programa seguido en ${label}.`
            : "Ningún programa seguido."
          : label
            ? `Ningún programa en ${label}.`
            : "Ningún programa encontrado.",
        "polite",
      );
      return;
    }
    const countText =
      nextRows.length === 1
        ? nextOnlyWatched
          ? "1 programa seguido"
          : "1 programa"
        : nextOnlyWatched
          ? `${nextRows.length} programas seguidos`
          : `${nextRows.length} programas`;
    announce(`Mostrando ${countText}${label ? ` en ${label}` : ""}.`, "polite");
  };

  const handleIndustryChange = (slug: IndustrySlug | null) => {
    onIndustry(slug);
    announceSelection(slug, effectiveOnlyWatched);
  };

  const handleResetFilters = () => {
    onIndustry(null);
    setOnlyWatched(false);
    announceSelection(null, false);
  };

  async function handleAddToTracker(p: Programme) {
    const key = programmeKey(p);
    if (addingKeys.has(key)) return;
    setAddingKeys((prev) => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
    try {
      const result = await addProgrammeToTracker(p);
      if (result.status === "added" || result.status === "exists") {
        if (result.storage === "remote") {
          tracked.markTracked(programmeToTrackedRef(p));
        } else if (tracked.isAccount) {
          tracked.markLapsed();
        }
        toast(
          result.status === "added"
            ? `${p.firm} añadida a tus candidaturas.`
            : `${p.firm} ya estaba en tus candidaturas.`,
        );
      } else {
        toast(result.message);
      }
    } finally {
      setAddingKeys((prev) => {
        if (!prev.has(key)) return prev;
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }
  }

  const handleToggleWatch = (p: Programme) => {
    const key = programmeKey(p);
    const result = toggleWatched(key);
    const nextSet = new Set(result.items);
    const nextCount = programmes.filter((item) => nextSet.has(programmeKey(item))).length;
    if (result.watched) {
      if (result.persisted) {
        toast(
          "Guardado solo en este navegador. Si quieres avisos por email, configura las alertas semanales.",
        );
      } else {
        toast(
          "Guardado solo para esta visita: tu navegador no deja guardar datos. Prueba en una ventana normal.",
        );
      }
    } else {
      toast(`${p.firm} quitado de tus programas seguidos.`);
      if (nextCount === 0) setOnlyWatched(false);
    }
    announce(
      nextCount === 0
        ? "No sigues ningún programa en este navegador."
        : nextCount === 1
          ? "Sigues 1 programa en este navegador."
          : `Sigues ${nextCount} programas en este navegador.`,
      "polite",
    );
  };

  const rows = useMemo(
    () =>
      programmes.filter(
        (p) =>
          (industry === null || p.industry === industry) &&
          (!effectiveOnlyWatched || watchedSet.has(programmeKey(p))),
      ),
    [programmes, industry, effectiveOnlyWatched, watchedSet],
  );
  const dated = rows.filter((p) => p.opens || p.closes);
  const undated = rows.filter((p) => !p.opens && !p.closes);
  const statusFor = (p: Programme): Status => (today ? statusOf(p, today) : "nodates");
  const datedListProps = {
    statusFor,
    watchedSet,
    addingKeys,
    getProgrammeStage: tracked.getProgrammeStage,
    onToggleWatch: handleToggleWatch,
    onAddToTracker: (p: Programme) => void handleAddToTracker(p),
  };
  const activeIndustryTitle = industry ? (getIndustryMeta(industry)?.title ?? null) : null;
  const eventsHref = industry ? `/eventos?industria=${industry}` : "/eventos";

  return (
    <div className={styles.view}>
      <div className={styles.controls}>
        <FilterBar
          activeCount={Number(industry !== null) + Number(effectiveOnlyWatched)}
          onReset={handleResetFilters}
        >
          <FilterGroup label="Industria">
            <Chip pressed={industry === null} onClick={() => handleIndustryChange(null)}>
              Todas
            </Chip>
            {INDUSTRY_META.map((i) => (
              <Chip
                key={i.slug}
                pressed={industry === i.slug}
                onClick={() => handleIndustryChange(i.slug)}
              >
                {i.title}
              </Chip>
            ))}
          </FilterGroup>
        </FilterBar>

        <div className={styles.exportRow}>
          {dated.length > 0 ? (
            <Button
              variant="secondary"
              onClick={() => downloadIndustryIcs(dated, industry, activeIndustryTitle)}
            >
              {activeIndustryTitle
                ? `Descargar plazos de ${activeIndustryTitle}`
                : "Descargar plazos publicados"}
            </Button>
          ) : null}
          <Link href={eventsHref} className={styles.alertLink}>
            {activeIndustryTitle
              ? `Ver eventos de ${activeIndustryTitle}`
              : "Ver radar de eventos y ferias"}
          </Link>
        </div>

        {watchedCount > 0 ? (
          <div className={styles.watchBar} role="region" aria-label="Programas seguidos">
            <div className={styles.watchCopy}>
              <p className={styles.watchSummary}>
                {watchedCount === 1
                  ? "Sigues 1 programa en este navegador."
                  : `Sigues ${watchedCount} programas en este navegador.`}
              </p>
              <p className={styles.watchHint}>
                Esta lista se guarda solo en tu navegador y no envía correos. Al configurar las
                alertas semanales, preseleccionaremos tus industrias automáticamente.
              </p>
            </div>
            <div className={styles.watchBarActions}>
              <Chip
                pressed={effectiveOnlyWatched}
                count={watchedCount}
                onClick={() => {
                  const next = !effectiveOnlyWatched;
                  setOnlyWatched(next);
                  announceSelection(industry, next);
                }}
              >
                Ver solo seguidos
              </Chip>
              <ButtonLink href="/alertas?origen=calendario" variant="secondary">
                Configurar avisos por email
              </ButtonLink>
            </div>
          </div>
        ) : (
          <p className={styles.alertPrompt}>
            ¿Quieres que te avisemos por email cuando salgan ofertas de tu industria?{" "}
            <Link href="/alertas" className={styles.alertLink}>
              Activa las alertas semanales.
            </Link>
          </p>
        )}
      </div>

      {effectiveOnlyWatched && rows.length === 0 ? (
        <EmptyState
          title="Ningún programa seguido en esta industria"
          headingLevel="h2"
          compact
          action={
            <Button variant="secondary" onClick={handleResetFilters}>
              Ver todos los programas
            </Button>
          }
        >
          No tienes programas seguidos en la industria seleccionada. Cambia el filtro de industria o
          vuelve a ver la lista completa.
        </EmptyState>
      ) : (
        <>
          {dated.length > 0 && today ? (
            <section aria-labelledby="cal-fechas" className={styles.section}>
              <h2 id="cal-fechas" className={styles.h2}>
                Con fechas publicadas
              </h2>
              <div className={styles.desktopOnly}>
                <Timeline rows={dated} today={today} />
              </div>
              <div className={styles.mobileOnly}>
                {groupByMonth(dated).map((g) => (
                  <div key={g.key} className={styles.monthGroup}>
                    <h3 className={styles.month}>{g.label}</h3>
                    <DatedRowList
                      rows={g.rows}
                      className={styles.cards}
                      heading="h4"
                      {...datedListProps}
                    />
                  </div>
                ))}
              </div>
              <DatedRowList
                rows={dated}
                className={`${styles.cards} ${styles.desktopOnly}`}
                {...datedListProps}
              />
            </section>
          ) : !effectiveOnlyWatched ? (
            <EmptyState
              title="Aún no hay fechas publicadas"
              headingLevel="h2"
              compact
              action={
                industry !== null ? (
                  <Button variant="secondary" onClick={() => onIndustry(null)}>
                    Ver todas las industrias
                  </Button>
                ) : undefined
              }
            >
              Ninguna de las webs oficiales que hemos revisado publica todavía fechas de apertura o
              cierre para esta selección. Cuando lo hagan, aparecerán aquí. Mientras, añade a tus
              candidaturas los programas de abajo que te interesen para no perderlos de vista.
            </EmptyState>
          ) : null}

          {undated.length > 0 && (
            <section aria-labelledby="cal-sin-fechas" className={styles.section}>
              <h2 id="cal-sin-fechas" className={styles.h2}>
                Programas que seguimos
              </h2>
              {byIndustry(undated).map((g) => (
                <div key={g.slug} className={styles.group}>
                  <h3 className={styles.groupTitle}>
                    {g.title}
                    <span className={styles.groupCount}> ({g.rows.length})</span>
                  </h3>
                  <ul className={styles.cards}>
                    {g.rows.map((p) => (
                      <CompactRow
                        key={`${p.firm}-${p.programme}`}
                        p={p}
                        watched={watchedSet.has(programmeKey(p))}
                        adding={addingKeys.has(programmeKey(p))}
                        trackedStage={tracked.getProgrammeStage(p)}
                        onToggleWatch={() => handleToggleWatch(p)}
                        onAddToTracker={() => void handleAddToTracker(p)}
                      />
                    ))}
                  </ul>
                </div>
              ))}
              <p className={styles.checked}>
                Webs oficiales comprobadas el {formatDate(latestCheck(undated))}.
              </p>
            </section>
          )}
        </>
      )}
    </div>
  );
}

/** Rows grouped by industry in catalogue order; industries without rows are left out. */
function byIndustry(rows: Programme[]) {
  return INDUSTRY_META.map((i) => ({
    slug: i.slug,
    title: i.title,
    rows: rows.filter((p) => p.industry === i.slug),
  })).filter((g) => g.rows.length > 0);
}

/** Most recent `checked_at` of the rows (ISO dates sort as strings). */
function latestCheck(rows: Programme[]): string {
  return rows.map((p) => p.checked_at).reduce((a, b) => (b > a ? b : a));
}

const INDUSTRY_SLUGS = new Set<string>(INDUSTRY_META.map((i) => i.slug));

/** Keeps the industry filter in the URL (`?industria=big-law`). */
function CalendarUrl({ programmes, today }: { programmes: Programme[]; today?: string }) {
  const { get, set } = useFilterParams();
  const [industry, setIndustry] = useState<IndustrySlug | null>(() => {
    const raw = get("industria");
    return raw && INDUSTRY_SLUGS.has(raw) ? (raw as IndustrySlug) : null;
  });
  return (
    <CalendarBody
      programmes={programmes}
      industry={industry}
      todayOverride={today}
      onIndustry={(slug) => {
        setIndustry(slug);
        set({ industria: slug });
      }}
    />
  );
}

export function CalendarView({
  programmes,
  companies = [],
  today,
}: {
  programmes: Programme[];
  companies?: readonly CompanyRef[];
  today?: string;
}) {
  return (
    <Companies value={companies}>
      <Suspense
        fallback={
          <CalendarBody
            programmes={programmes}
            industry={null}
            todayOverride={today}
            onIndustry={() => {}}
          />
        }
      >
        <CalendarUrl programmes={programmes} today={today} />
      </Suspense>
    </Companies>
  );
}
