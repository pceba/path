"use client";

import Link from "next/link";
import { Suspense, useMemo, useState, useSyncExternalStore } from "react";
import {
  Button,
  ButtonLink,
  Chip,
  EmptyState,
  FilterBar,
  FilterGroup,
  Tag,
  toast,
  useFilterParams,
} from "@/components/ui";
import { RouteArt } from "@/components/data-views/RouteArt";
import { buildIcs, buildProgrammesIcs } from "@/lib/calendar/ics";
import {
  formatDate,
  groupByMonth,
  MONTHS_ES,
  statusLabel,
  statusOf,
  todayIso,
} from "@/lib/calendar/status";
import { addToLocalTracker } from "@/lib/calendar/tracker";
import { PROGRAMME_LABELS, type Programme, type Status } from "@/lib/calendar/types";
import {
  getWatchlistServerSnapshot,
  getWatchlistSnapshot,
  programmeKey,
  subscribeWatchlist,
  toggleWatched,
} from "@/lib/calendar/watchlist";
import { INDUSTRIES, type IndustrySlug } from "../../../content/catalog";
import styles from "./calendar.module.css";

const TONE: Record<Status, "success" | "accent" | "muted" | "neutral"> = {
  open: "success",
  soon: "accent",
  closed: "muted",
  nodates: "neutral",
};

const noop = () => () => {};

function downloadIcs(p: Programme) {
  const ics = buildIcs(p);
  if (!ics) return;
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${p.firm.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${p.programme}.ics`;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function downloadIndustryIcs(
  rows: readonly Programme[],
  industrySlug: IndustrySlug | null,
  industryTitle: string | null,
) {
  const ics = buildProgrammesIcs(rows, { label: industryTitle ?? undefined });
  if (!ics) return;
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `path-plazos-${industrySlug ?? "todas"}.ics`;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast(
    industryTitle
      ? `Calendario .ics de ${industryTitle} descargado.`
      : "Calendario .ics con todos los plazos publicados descargado.",
  );
}

function addToTracker(p: Programme) {
  const result = addToLocalTracker(p);
  if (result === "added") toast(`${p.firm} añadida a tus candidaturas.`);
  else if (result === "exists") toast(`${p.firm} ya estaba en tus candidaturas.`);
  else
    toast(
      "No la hemos añadido: tu navegador no deja guardar datos. Prueba en una ventana normal, no privada.",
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
      className={`${styles.watchBtn} ${watched ? styles.watchBtnOn : ""}`}
      aria-pressed={watched}
      onClick={onToggle}
    >
      <svg viewBox="0 0 20 20" aria-hidden="true" className={styles.watchIcon}>
        {watched ? (
          <path
            d="M4.5 10.5l3.5 3.5 7.5-8"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M10 3a4.5 4.5 0 0 0-4.5 4.5v2.7L4 12.8c-.2.4.1.9.6.9h10.8c.5 0 .8-.5.6-.9l-1.5-2.6V7.5A4.5 4.5 0 0 0 10 3zm-1.8 12.2a2 2 0 0 0 3.6 0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
      {watched ? "Siguiendo" : "Avísame cuando abra"}
      <span className={styles.sr}>
        {" "}
        ({p.firm}, {PROGRAMME_LABELS[p.programme]})
      </span>
    </button>
  );
}

function Row({
  p,
  status,
  watched,
  onToggleWatch,
}: {
  p: Programme;
  status: Status;
  watched: boolean;
  onToggleWatch: () => void;
}) {
  const dated = p.opens !== null || p.closes !== null;
  return (
    <li className={styles.row}>
      <div className={styles.rowHead}>
        <h3 className={styles.firm}>{p.firm}</h3>
        <Tag tone={TONE[status]}>{statusLabel(status)}</Tag>
        <Tag tone="muted">{PROGRAMME_LABELS[p.programme]}</Tag>
      </div>
      <p className={styles.dates}>
        {dated ? (
          <>
            {p.opens ? `Abre el ${formatDate(p.opens)}` : "Apertura sin fecha"}
            {", "}
            {p.closes ? `cierra el ${formatDate(p.closes)}` : "cierre sin fecha"}
          </>
        ) : (
          "Fechas aún no publicadas: mira la web oficial"
        )}
      </p>
      <p className={styles.note}>{p.status_note}</p>
      <div className={styles.actions}>
        <WatchButton p={p} watched={watched} onToggle={onToggleWatch} />
        <Button variant="secondary" onClick={() => addToTracker(p)}>
          Añadir a candidaturas
        </Button>
        {dated ? (
          <Button variant="ghost" onClick={() => downloadIcs(p)}>
            Añadir al calendario
          </Button>
        ) : null}
        <a className={styles.source} href={p.source_url} target="_blank" rel="noopener noreferrer">
          Web oficial
          <span className={styles.sr}> de {p.firm} (se abre en una pestaña nueva)</span>
        </a>
      </div>
      <p className={styles.checked}>Comprobado el {formatDate(p.checked_at)}.</p>
    </li>
  );
}

/**
 * Programme without published dates: name, kind, the official page. One line on desktop. No
 * "Sin fechas" tag and no disabled calendar button: the single notice above says it once.
 */
function CompactRow({
  p,
  watched,
  onToggleWatch,
}: {
  p: Programme;
  watched: boolean;
  onToggleWatch: () => void;
}) {
  return (
    <li className={styles.compact}>
      <div className={styles.compactName}>
        <h4 className={styles.firm}>{p.firm}</h4>
        <Tag tone="muted">{PROGRAMME_LABELS[p.programme]}</Tag>
      </div>
      <p className={styles.compactNote}>{p.status_note}</p>
      <div className={styles.compactActions}>
        <WatchButton p={p} watched={watched} onToggle={onToggleWatch} />
        <Button variant="ghost" onClick={() => addToTracker(p)}>
          Añadir a candidaturas
          <span className={styles.sr}> ({p.firm})</span>
        </Button>
        <a className={styles.source} href={p.source_url} target="_blank" rel="noopener noreferrer">
          Web oficial
          <span className={styles.sr}> de {p.firm} (se abre en una pestaña nueva)</span>
        </a>
      </div>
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
    <div className={styles.timeline} role="table" aria-label="Calendario de 12 meses">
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
        return (
          <div key={`${p.firm}-${p.programme}`} className={styles.tlRow} role="row">
            <span role="rowheader" className={styles.tlLabel}>
              {p.firm} ({PROGRAMME_LABELS[p.programme]})
            </span>
            <span role="cell" className={styles.tlTrack}>
              {visible ? (
                <span
                  className={styles.bar}
                  style={{ gridColumn: `${a} / ${b + 1}` }}
                  title={`${p.opens ?? "?"} → ${p.closes ?? "?"}`}
                />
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
}: {
  programmes: Programme[];
  industry: IndustrySlug | null;
  onIndustry: (slug: IndustrySlug | null) => void;
}) {
  const today = useSyncExternalStore(
    noop,
    () => todayIso(),
    () => null,
  );
  const watchedKeys = useSyncExternalStore(
    subscribeWatchlist,
    getWatchlistSnapshot,
    getWatchlistServerSnapshot,
  );
  const [onlyWatched, setOnlyWatched] = useState(false);

  const watchedSet = useMemo(() => new Set(watchedKeys), [watchedKeys]);
  const watchedCount = useMemo(
    () => programmes.filter((p) => watchedSet.has(programmeKey(p))).length,
    [programmes, watchedSet],
  );
  const effectiveOnlyWatched = onlyWatched && watchedCount > 0;

  const handleToggleWatch = (p: Programme) => {
    const key = programmeKey(p);
    const result = toggleWatched(key);
    if (result.watched) {
      if (result.persisted) {
        toast(
          "Guardado en tus programas seguidos. Activa las alertas por email para recibir novedades.",
        );
      } else {
        toast(
          "Guardado solo para esta visita: tu navegador no deja guardar datos. Prueba en una ventana normal.",
        );
      }
    } else {
      toast(`${p.firm} quitado de tus programas seguidos.`);
      const nextSet = new Set(result.items);
      const remaining = programmes.filter((item) => nextSet.has(programmeKey(item))).length;
      if (remaining === 0) setOnlyWatched(false);
    }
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
  const activeIndustryTitle = industry
    ? (INDUSTRIES.find((i) => i.slug === industry)?.title ?? null)
    : null;
  const eventsHref = industry ? `/eventos?industria=${industry}` : "/eventos";

  return (
    <div className={styles.view}>
      <div className={styles.controls}>
        <FilterBar activeCount={Number(industry !== null)}>
          <FilterGroup label="Industria">
            <Chip pressed={industry === null} onClick={() => onIndustry(null)}>
              Todas
            </Chip>
            {INDUSTRIES.map((i) => (
              <Chip key={i.slug} pressed={industry === i.slug} onClick={() => onIndustry(i.slug)}>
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
                ? `Descargar plazos de ${activeIndustryTitle} (.ics)`
                : "Descargar plazos publicados (.ics)"}
            </Button>
          ) : null}
          <Link href={eventsHref} className={styles.alertLink}>
            {activeIndustryTitle
              ? `Ver eventos de ${activeIndustryTitle} (.ics por industria)`
              : "Ver radar de eventos y ferias (.ics por industria)"}
          </Link>
        </div>

        {watchedCount > 0 ? (
          <div className={styles.watchBar} role="region" aria-label="Programas seguidos">
            <p className={styles.watchSummary}>
              {watchedCount === 1
                ? "Sigues 1 programa en este navegador."
                : `Sigues ${watchedCount} programas en este navegador.`}
            </p>
            <div className={styles.watchBarActions}>
              <Chip
                pressed={effectiveOnlyWatched}
                count={watchedCount}
                onClick={() => setOnlyWatched((prev) => !prev)}
              >
                Ver solo seguidos
              </Chip>
              <ButtonLink href="/alertas" variant="secondary">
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
          live
          action={
            <Button
              variant="secondary"
              onClick={() => {
                onIndustry(null);
                setOnlyWatched(false);
              }}
            >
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
            <section aria-labelledby="cal-fechas">
              <h2 id="cal-fechas" className={styles.h2}>
                Con fechas publicadas
              </h2>
              <div className={styles.desktopOnly}>
                <Timeline rows={dated} today={today} />
              </div>
              <div className={styles.mobileOnly}>
                {groupByMonth(dated).map((g) => (
                  <div key={g.key}>
                    <h3 className={styles.month}>{g.label}</h3>
                    <ul className={styles.list}>
                      {g.rows.map((p) => (
                        <Row
                          key={`${p.firm}-${p.programme}`}
                          p={p}
                          status={statusFor(p)}
                          watched={watchedSet.has(programmeKey(p))}
                          onToggleWatch={() => handleToggleWatch(p)}
                        />
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <ul className={`${styles.list} ${styles.desktopOnly}`}>
                {dated.map((p) => (
                  <Row
                    key={`${p.firm}-${p.programme}`}
                    p={p}
                    status={statusFor(p)}
                    watched={watchedSet.has(programmeKey(p))}
                    onToggleWatch={() => handleToggleWatch(p)}
                  />
                ))}
              </ul>
            </section>
          ) : !effectiveOnlyWatched ? (
            <EmptyState
              title="Aún no hay fechas publicadas"
              illustration={<RouteArt kind="dates" />}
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
            <section aria-labelledby="cal-sin-fechas">
              <h2 id="cal-sin-fechas" className={styles.h2}>
                Programas que seguimos
              </h2>
              {byIndustry(undated).map((g) => (
                <div key={g.slug} className={styles.group}>
                  <h3 className={styles.groupTitle}>
                    {g.title}
                    <span className={styles.groupCount}> ({g.rows.length})</span>
                  </h3>
                  <ul className={styles.compactList}>
                    {g.rows.map((p) => (
                      <CompactRow
                        key={`${p.firm}-${p.programme}`}
                        p={p}
                        watched={watchedSet.has(programmeKey(p))}
                        onToggleWatch={() => handleToggleWatch(p)}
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
  return INDUSTRIES.map((i) => ({
    slug: i.slug,
    title: i.title,
    rows: rows.filter((p) => p.industry === i.slug),
  })).filter((g) => g.rows.length > 0);
}

/** Most recent `checked_at` of the rows (ISO dates sort as strings). */
function latestCheck(rows: Programme[]): string {
  return rows.map((p) => p.checked_at).reduce((a, b) => (b > a ? b : a));
}

const INDUSTRY_SLUGS = new Set<string>(INDUSTRIES.map((i) => i.slug));

/** Keeps the industry filter in the URL (`?industria=big-law`). */
function CalendarUrl({ programmes }: { programmes: Programme[] }) {
  const { get, set } = useFilterParams();
  const [industry, setIndustry] = useState<IndustrySlug | null>(() => {
    const raw = get("industria");
    return raw && INDUSTRY_SLUGS.has(raw) ? (raw as IndustrySlug) : null;
  });
  return (
    <CalendarBody
      programmes={programmes}
      industry={industry}
      onIndustry={(slug) => {
        setIndustry(slug);
        set({ industria: slug });
      }}
    />
  );
}

export function CalendarView({ programmes }: { programmes: Programme[] }) {
  return (
    <Suspense
      fallback={<CalendarBody programmes={programmes} industry={null} onIndustry={() => {}} />}
    >
      <CalendarUrl programmes={programmes} />
    </Suspense>
  );
}
