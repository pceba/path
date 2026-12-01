"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import {
  Button,
  Chip,
  Dialog,
  EmptyState,
  FilterBar,
  FilterGroup,
  SearchField,
  Segmented,
  SortSelect,
  Tag,
  toast,
} from "@/components/ui";
import { RouteArt } from "@/components/data-views/RouteArt";
import { loadProfile } from "@/components/match/profile-store";
import { addPostingApplication, type PostingResult } from "@/lib/tracker/actions";
import { loadLocal, saveLocal } from "@/lib/tracker/store";
import {
  CITIES,
  INDUSTRY_LABELS,
  LEVELS,
  sourceLabel,
  type Filters,
  type Industry,
  type Level,
  type Posting,
} from "@/lib/postings/types";
import {
  buildHref,
  DENSITY_KEY,
  isCompanyBoard,
  isNew,
  orderByRanking,
  parseDensity,
  postingToApplication,
  searchPostings,
  type Density,
  type SortMode,
} from "./logic";
import styles from "./postings.module.css";

const MONTHS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sept",
  "oct",
  "nov",
  "dic",
];
const MADRID = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Madrid",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

/**
 * Same text on the server (UTC, Node ICU) and in the browser (local zone, browser ICU): the day is
 * taken in Europe/Madrid and the month names are ours, so hydration never sees a different date.
 */
export function formatPosted(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const parts = Object.fromEntries(MADRID.formatToParts(d).map((p) => [p.type, p.value]));
  return `${Number(parts.day)} ${MONTHS[Number(parts.month) - 1]} ${parts.year}`;
}

function Wordmark({ name }: { name: string }) {
  return (
    <span className={styles.wordmark}>
      <span className={styles.monogram} aria-hidden="true">
        {name.trim().charAt(0).toUpperCase()}
      </span>
      <span className={styles.firm}>{name}</span>
    </span>
  );
}

function Chips<T extends string>({
  label,
  items,
  active,
  hrefFor,
}: {
  label: string;
  items: { value: T; label: string }[];
  active?: T;
  hrefFor: (value: T | undefined) => string;
}) {
  return (
    <FilterGroup label={label}>
      <Chip href={hrefFor(undefined)} scroll={false} pressed={!active}>
        Todas
      </Chip>
      {items.map((i) => (
        <Chip key={i.value} href={hrefFor(i.value)} scroll={false} pressed={active === i.value}>
          {i.label}
        </Chip>
      ))}
    </FilterGroup>
  );
}

export function PostingsBrowser({
  postings,
  filters,
  initialQuery,
  initialSort,
  pageSize,
  signedIn = false,
}: {
  postings: Posting[];
  filters: Filters;
  initialQuery: string;
  initialSort: SortMode;
  pageSize: number;
  /** Decided on the server from the session cookie: true saves to the account, false to this browser. */
  signedIn?: boolean;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<SortMode>(initialSort);
  const [hasProfile, setHasProfile] = useState(false);
  const [ranking, setRanking] = useState<{ index: number }[] | null>(null);
  const [rankError, setRankError] = useState(false);
  const [open, setOpen] = useState<Posting | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [density, setDensity] = useState<Density>("comfortable");
  const opener = useRef<HTMLElement | null>(null);

  // Browser-only state: the profile (localStorage) and the clock, read after hydration.
  useEffect(() => {
    void Promise.resolve().then(() => {
      setHasProfile(loadProfile() !== null);
      setNow(Date.now());
      try {
        setDensity(parseDensity(localStorage.getItem(DENSITY_KEY)));
      } catch {
        // Storage blocked: keep the comfortable default.
      }
    });
  }, []);

  // Keep search and sort in the URL without a server round trip.
  useEffect(() => {
    const href = buildHref({ ...filters, q: query, sort });
    if (href !== window.location.pathname + window.location.search) {
      window.history.replaceState(window.history.state, "", href);
    }
  }, [filters, query, sort]);

  const effectiveSort: SortMode = sort === "encaje" && hasProfile ? "encaje" : "recientes";

  useEffect(() => {
    if (effectiveSort !== "encaje") return;
    const profile = loadProfile();
    if (!profile) return;
    let cancelled = false;
    import("@/components/match/engine")
      .then((m) => m.rankPostings(profile, postings))
      .then((r) => {
        if (cancelled) return;
        setRankError(false);
        setRanking(r);
      })
      .catch(() => {
        if (!cancelled) setRankError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveSort, postings]);

  const shown = useMemo(() => {
    const ordered =
      effectiveSort === "encaje" && ranking && !rankError
        ? orderByRanking(postings, ranking)
        : postings;
    return searchPostings(ordered, query);
  }, [postings, ranking, rankError, effectiveSort, query]);

  const hrefWith = (patch: Partial<Filters>) => buildHref({ ...filters, ...patch, q: query, sort });
  const filtered = Boolean(filters.industry || filters.level || filters.city || filters.remote);
  const searching = query.trim() !== "";

  function chooseDensity(next: Density) {
    setDensity(next);
    try {
      localStorage.setItem(DENSITY_KEY, next);
    } catch {
      // Not remembered, still applied for this visit.
    }
  }

  // With nothing on the table (no rows, no filter, no search) the filters would filter nothing.
  const showFilters = postings.length > 0 || filtered || searching;

  /** Browser board: the only home of a visitor without an account (and the fallback if the session lapsed). */
  function addToLocalBoard(p: Posting) {
    const items = loadLocal();
    if (items.some((a) => a.url === p.source_url)) {
      toast("Ya está en tus candidaturas.");
      return;
    }
    const ok = saveLocal([postingToApplication(p), ...items]);
    toast(
      ok
        ? `${p.company} añadida a tus candidaturas.`
        : "No la hemos añadido: tu navegador no deja guardar datos. Prueba en una ventana normal, no privada.",
    );
  }

  /** Signed in: save to the account (`applications`); signed out: keep the local board. */
  async function addToTracker(p: Posting) {
    if (!signedIn) {
      addToLocalBoard(p);
      return;
    }
    let result: PostingResult;
    try {
      result = await addPostingApplication(postingToApplication(p));
    } catch {
      toast("No hemos podido guardarla en tu cuenta. Inténtalo de nuevo.");
      return;
    }
    if (result.signedOut) {
      // The session ended while the page was open: do not lose the click.
      addToLocalBoard(p);
      return;
    }
    if (result.error) {
      toast(result.error);
      return;
    }
    toast(
      result.duplicate
        ? "Ya está en tus candidaturas."
        : `${p.company} añadida a tus candidaturas.`,
    );
  }

  const openSrc = open ? sourceLabel(open) : null;
  const openPosted = open ? formatPosted(open.posted_at) : null;

  return (
    <>
      {showFilters ? (
        <FilterBar
          activeCount={
            [filters.industry, filters.level, filters.city, filters.remote].filter(Boolean).length
          }
          search={
            <SearchField
              label="Buscar"
              hideLabel={false}
              value={query}
              maxLength={80}
              placeholder="Empresa, puesto o ciudad"
              onChange={setQuery}
            />
          }
          sort={
            <SortSelect
              label="Ordenar"
              value={effectiveSort}
              onChange={(v) => setSort(v === "encaje" ? "encaje" : "recientes")}
              options={[
                { value: "recientes", label: "Más recientes" },
                ...(hasProfile ? [{ value: "encaje", label: "Encaje con tu perfil" }] : []),
              ]}
            />
          }
        >
          <Chips<Industry>
            label="Industria"
            items={Object.entries(INDUSTRY_LABELS).map(([value, label]) => ({
              value: value as Industry,
              label,
            }))}
            active={filters.industry}
            hrefFor={(v) => hrefWith({ industry: v })}
          />
          <Chips<Level>
            label="Nivel"
            items={Object.entries(LEVELS).map(([value, label]) => ({
              value: value as Level,
              label,
            }))}
            active={filters.level}
            hrefFor={(v) => hrefWith({ level: v })}
          />
          <Chips<string>
            label="Ciudad"
            items={CITIES}
            active={filters.city}
            hrefFor={(v) => hrefWith({ city: v })}
          />
          <FilterGroup label="Modalidad">
            <Chip
              href={hrefWith({ remote: filters.remote ? undefined : true })}
              scroll={false}
              pressed={Boolean(filters.remote)}
            >
              Solo remoto
            </Chip>
          </FilterGroup>
        </FilterBar>
      ) : null}

      <section className={styles.results} aria-label="Resultados" aria-live="polite">
        {effectiveSort === "encaje" && ranking && !rankError ? (
          <p className={styles.note}>
            Orden según tu perfil, solo por los títulos: es un orden, no un veredicto.
          </p>
        ) : null}
        {rankError ? (
          <p className={styles.note}>
            No se ha podido calcular el encaje; se muestran las recientes.
          </p>
        ) : null}

        {shown.length === 0 ? (
          <EmptyState
            headingLevel="h2"
            illustration={<RouteArt kind="postings" />}
            title={
              searching
                ? "Nada coincide con tu búsqueda"
                : filtered
                  ? "Ninguna oferta con esos filtros"
                  : "Aún no hay ofertas"
            }
          >
            {searching
              ? "Prueba con otra palabra o borra la búsqueda."
              : filtered
                ? "Prueba con menos filtros o quita la ciudad. Algunas industrias tienen pocas ofertas públicas."
                : "Estamos conectando las fuentes. La lista se rellena sola una vez al día: vuelve en unos días."}
            {filtered || searching ? (
              <>
                {" "}
                <Link href="/ofertas" className={styles.reset} onClick={() => setQuery("")}>
                  Quitar filtros
                </Link>
              </>
            ) : null}
          </EmptyState>
        ) : (
          <>
            <div className={styles.listHead}>
              <p className={styles.count}>
                {postings.length >= pageSize && !searching
                  ? `Las ${pageSize} más recientes`
                  : `${shown.length} ${shown.length === 1 ? "oferta" : "ofertas"}`}
              </p>
              <Segmented<Density>
                label="Densidad de la lista"
                value={density}
                onChange={chooseDensity}
                options={[
                  { value: "comfortable", label: "Cómodo" },
                  { value: "compact", label: "Compacto" },
                ]}
              />
            </div>
            <ul className={density === "compact" ? styles.rows : styles.list}>
              {shown.map((p) => {
                const src = sourceLabel(p);
                const posted = formatPosted(p.posted_at);
                const where = [
                  p.city ?? p.location,
                  p.remote && !p.location?.toLowerCase().includes("remot") ? "Remoto" : null,
                ]
                  .filter(Boolean)
                  .join(", ");
                const fresh = now !== null && isNew(p, now);
                const openIt = (e: MouseEvent<HTMLButtonElement>) => {
                  opener.current = e.currentTarget;
                  setOpen(p);
                };
                if (density === "compact") {
                  return (
                    <li key={p.id} data-testid="posting">
                      <article className={styles.row}>
                        <h2 className={styles.rowTitle}>
                          <button type="button" className={styles.titleButton} onClick={openIt}>
                            {p.title}
                          </button>
                        </h2>
                        <p className={styles.rowCompany}>{p.company}</p>
                        <p className={styles.rowMeta}>
                          <Tag tone="accent">{LEVELS[p.level] ?? p.level}</Tag>
                          {fresh ? <Tag tone="success">Nueva</Tag> : null}
                          {where ? <span>{where}</span> : null}
                        </p>
                        <Button variant="secondary" onClick={() => addToTracker(p)}>
                          Añadir
                          <span className={styles.sr}>
                            {" "}
                            a candidaturas ({p.title}, {p.company})
                          </span>
                        </Button>
                      </article>
                    </li>
                  );
                }
                return (
                  <li key={p.id} data-testid="posting">
                    <article className={styles.entry}>
                      <div className={styles.entryMain}>
                        <h2 className={styles.entryTitle}>
                          <button type="button" className={styles.titleButton} onClick={openIt}>
                            {p.title}
                          </button>
                        </h2>
                        <Wordmark name={p.company} />
                        {where ? <p className={styles.where}>{where}</p> : null}
                      </div>
                      <div className={styles.entryMeta}>
                        <p className={styles.chipsRow}>
                          <Tag tone="accent">{LEVELS[p.level] ?? p.level}</Tag>
                          <Tag>{INDUSTRY_LABELS[p.industry] ?? INDUSTRY_LABELS.other}</Tag>
                          {fresh ? <Tag tone="success">Nueva</Tag> : null}
                        </p>
                        <p className={styles.source}>
                          Fuente: {src.name}
                          {posted ? `, ${posted}` : ""}
                        </p>
                      </div>
                      <div className={styles.entryAction}>
                        <Button variant="secondary" onClick={() => addToTracker(p)}>
                          Añadir a candidaturas
                          <span className={styles.sr}>
                            {" "}
                            ({p.title}, {p.company})
                          </span>
                        </Button>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <Dialog
        open={open !== null}
        onClose={() => {
          setOpen(null);
          opener.current?.focus();
        }}
        title={open?.title ?? "Oferta"}
      >
        {open && openSrc ? (
          <div className={styles.detail}>
            <Wordmark name={open.company} />
            <p className={styles.chipsRow}>
              <Tag tone="accent">{LEVELS[open.level] ?? open.level}</Tag>
              <Tag>{INDUSTRY_LABELS[open.industry] ?? INDUSTRY_LABELS.other}</Tag>
              {open.remote ? <Tag tone="muted">Remoto</Tag> : null}
            </p>
            {open.location ? <p className={styles.where}>{open.location}</p> : null}
            <p className={styles.meta}>
              Fuente:{" "}
              {openSrc.url ? (
                <a
                  className={open.source === "adzuna" ? styles.adzuna : undefined}
                  href={openSrc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {openSrc.name}
                </a>
              ) : (
                openSrc.name
              )}
              {openPosted ? `, ${openPosted}` : ""}
            </p>
            <p className={styles.meta}>
              Solo mostramos el título y los datos básicos. Confirma en el anuncio que sigue
              abierto.
            </p>
            <div className={styles.dialogActions}>
              <a
                className={styles.primaryLink}
                href={open.source_url}
                target="_blank"
                rel="noopener noreferrer nofollow"
              >
                {isCompanyBoard(open)
                  ? "Solicitar en la web de la empresa"
                  : "Ver el anuncio original"}
                <span className={styles.sr}> (se abre en otra pestaña)</span>
              </a>
              <Button variant="secondary" onClick={() => addToTracker(open)}>
                Añadir a candidaturas
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </>
  );
}
