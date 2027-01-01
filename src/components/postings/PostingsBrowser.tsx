"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar, FilterGroup, SearchField, SortSelect } from "@/components/ui/FilterBar";
import { announce } from "@/components/ui/LiveRegion";
import { Notice } from "@/components/ui/Notice";
import { Segmented } from "@/components/ui/Segmented";
import { Tag } from "@/components/ui/Tag";
import { toast } from "@/components/ui/Toast";
import { CompanyLogo } from "@/components/companies/CompanyLogo";
import { matchCompany, type CompanyRef } from "@/lib/companies/match";
import { loadProfile } from "@/components/match/profile-store";
import { TrackedStatus } from "@/components/tracker/TrackedStatus";
import { useTrackedRefs } from "@/components/tracker/useTrackedRefs";
import { addPostingApplication, type PostingResult } from "@/lib/tracker/actions";
import { loadLocal, saveLocal } from "@/lib/tracker/store";
import { postingToTrackedRef, type TrackedRef } from "@/lib/tracker/tracked-refs";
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
  buildAlertsHref,
  buildHref,
  DENSITY_KEY,
  filterByIndustries,
  isCompanyBoard,
  isNew,
  orderByRanking,
  parseDensity,
  postingToApplication,
  searchPostings,
  type Density,
  type SortMode,
} from "./logic";
import { Firm } from "./Firm";
import { formatDay } from "./format";
import { SaveButton } from "./SaveButton";
import { SavedImportBanner } from "./SavedImportBanner";
import { useSavedPostings } from "./useSavedPostings";
import button from "@/components/ui/button.module.css";
import styles from "./postings.module.css";

export const formatPosted = formatDay;

function Chips<T extends string>({
  label,
  items,
  active,
  hrefFor,
  allLabel = "Todas",
}: {
  label: string;
  items: { value: T; label: string }[];
  active?: T;
  hrefFor: (value: T | undefined) => string;
  allLabel?: string;
}) {
  return (
    <FilterGroup label={label}>
      <Chip href={hrefFor(undefined)} scroll={false} pressed={!active}>
        {allLabel}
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
  loadError = false,
  filters,
  initialQuery,
  initialSort,
  pageSize,
  signedIn = false,
  savedRefs = [],
  trackedRefs = [],
  targetIndustries = [],
  initialOnlyMySectors = false,
  onlySaved = false,
  companies = [],
}: {
  postings: Posting[];
  /** True when the backend postings query failed (distinct from an empty or unconfigured table). */
  loadError?: boolean;
  filters: Filters;
  initialQuery: string;
  initialSort: SortMode;
  pageSize: number;
  /** Decided on the server from the session cookie: true saves to the account, false to this browser. */
  signedIn?: boolean;
  /** Signed in: the links of the postings already saved in the account (read on the server). */
  savedRefs?: string[];
  /** Signed in: compact tracker refs hydrated on the server. */
  trackedRefs?: TrackedRef[];
  /** Signed in: normalized Rust engine industries saved in the user's account profile. */
  targetIndustries?: readonly Industry[];
  /** `?mis_sectores=1`: start with the user's saved onboarding sectors filter active. */
  initialOnlyMySectors?: boolean;
  /** `?guardadas=1`: show only the saved postings among the ones loaded. */
  onlySaved?: boolean;
  /** Firms with a profile: their postings carry the logo and link to it. */
  companies?: readonly CompanyRef[];
}) {
  const [retrying, setRetrying] = useState(false);
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState<SortMode>(initialSort);
  const [onlyMySectors, setOnlyMySectors] = useState(
    Boolean(initialOnlyMySectors && signedIn && targetIndustries.length > 0 && !filters.industry),
  );
  const [prevIndustry, setPrevIndustry] = useState(filters.industry);
  const [prevInitialMySectors, setPrevInitialMySectors] = useState(initialOnlyMySectors);
  if (prevIndustry !== filters.industry) {
    setPrevIndustry(filters.industry);
    if (filters.industry) setOnlyMySectors(false);
  }
  if (prevInitialMySectors !== initialOnlyMySectors) {
    setPrevInitialMySectors(initialOnlyMySectors);
    setOnlyMySectors(
      Boolean(initialOnlyMySectors && signedIn && targetIndustries.length > 0 && !filters.industry),
    );
  }
  const showMySectorsToggle = signedIn && targetIndustries.length > 0 && !filters.industry;
  const mySectorsActive = showMySectorsToggle && onlyMySectors;
  const [hasProfile, setHasProfile] = useState(false);
  const [ranking, setRanking] = useState<{ index: number }[] | null>(null);
  const [rankError, setRankError] = useState(false);
  const [open, setOpen] = useState<Posting | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [density, setDensity] = useState<Density>("comfortable");
  const [addingRef, setAddingRef] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const saves = useSavedPostings({ signedIn, initialRefs: savedRefs });
  const tracked = useTrackedRefs({ signedIn, initialRefs: trackedRefs });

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

  // Keep search, sort, and Mis sectores in the URL without a server round trip.
  useEffect(() => {
    const href = buildHref({
      ...filters,
      q: query,
      sort,
      saved: onlySaved,
      mySectors: mySectorsActive,
    });
    if (href !== window.location.pathname + window.location.search) {
      window.history.replaceState(window.history.state, "", href);
    }
  }, [filters, query, sort, onlySaved, mySectorsActive]);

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
        if (!cancelled) {
          setRankError(true);
          announce("No se ha podido calcular el encaje; se muestran las recientes.", "polite");
        }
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
    const bySectors = mySectorsActive ? filterByIndustries(ordered, targetIndustries) : ordered;
    const found = searchPostings(bySectors, query);
    return onlySaved ? found.filter((p) => saves.refs.has(p.source_url)) : found;
  }, [
    postings,
    ranking,
    rankError,
    effectiveSort,
    mySectorsActive,
    targetIndustries,
    query,
    onlySaved,
    saves.refs,
  ]);

  const hrefWith = (patch: Partial<Filters> & { saved?: boolean; mySectors?: boolean }) =>
    buildHref({
      saved: onlySaved,
      mySectors: mySectorsActive,
      ...filters,
      ...patch,
      q: query,
      sort,
    });
  const filtered = Boolean(
    filters.industry ||
    mySectorsActive ||
    filters.level ||
    filters.city ||
    filters.remote ||
    onlySaved,
  );
  const searching = query.trim() !== "";
  const hasSearchFilters = Boolean(
    filters.industry || filters.level || filters.city || filters.remote || searching,
  );
  const emptyNoSaves = onlySaved && saves.refs.size === 0 && !searching;
  const alertsHref = buildAlertsHref({ ...filters, q: query });

  const prevStatusKey = useRef<string | null>(null);
  const prevQuery = useRef(query.trim());

  useEffect(() => {
    const trimmed = query.trim();
    const loadingSaved = onlySaved && !saves.ready;
    const statusKey = [
      filters.industry ?? "",
      mySectorsActive,
      filters.level ?? "",
      filters.city ?? "",
      Boolean(filters.remote),
      onlySaved,
      trimmed,
      effectiveSort,
      loadingSaved,
      shown.length,
    ].join("|");

    if (prevStatusKey.current === null) {
      prevStatusKey.current = statusKey;
      prevQuery.current = trimmed;
      return;
    }
    if (prevStatusKey.current === statusKey) return;

    const queryChanged = prevQuery.current !== trimmed;
    prevStatusKey.current = statusKey;
    prevQuery.current = trimmed;

    const message = loadingSaved
      ? "Buscando tus ofertas guardadas…"
      : shown.length === 0
        ? onlySaved && saves.refs.size === 0 && !searching
          ? "Aún no has guardado ninguna oferta."
          : searching
            ? "Nada coincide con tu búsqueda."
            : filtered
              ? "Ninguna oferta con esos filtros."
              : "Aún no hay ofertas."
        : postings.length >= pageSize && !searching && !onlySaved && !mySectorsActive
          ? `Mostrando las ${pageSize} ofertas más recientes.`
          : `${shown.length === 1 ? "1 oferta" : `${shown.length} ofertas`}.`;

    if (queryChanged && !loadingSaved) {
      const id = window.setTimeout(() => announce(message, "polite"), 250);
      return () => window.clearTimeout(id);
    }
    announce(message, "polite");
  }, [
    filters.industry,
    mySectorsActive,
    filters.level,
    filters.city,
    filters.remote,
    onlySaved,
    query,
    effectiveSort,
    saves.ready,
    saves.refs.size,
    shown.length,
    postings.length,
    pageSize,
    searching,
    filtered,
  ]);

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
    if (!tracked.isAccount) {
      addToLocalBoard(p);
      return;
    }
    if (addingRef !== null) return;
    setAddingRef(p.source_url);
    let result: PostingResult;
    try {
      result = await addPostingApplication(postingToApplication(p));
    } catch {
      toast("No hemos podido guardarla en tu cuenta. Inténtalo de nuevo.");
      return;
    } finally {
      setAddingRef((cur) => (cur === p.source_url ? null : cur));
    }
    if (result.signedOut) {
      // The session ended while the page was open: do not lose the click.
      tracked.markLapsed();
      addToLocalBoard(p);
      return;
    }
    if (result.error) {
      toast(result.error);
      return;
    }
    tracked.markTracked(postingToTrackedRef(p));
    toast(
      result.duplicate
        ? "Ya está en tus candidaturas."
        : `${p.company} añadida a tus candidaturas.`,
    );
  }

  const openSrc = open ? sourceLabel(open) : null;
  const openPosted = open ? formatPosted(open.posted_at) : null;
  const openTrackedStage = open ? tracked.getPostingStage(open.source_url) : undefined;

  return (
    <>
      {showFilters ? (
        <FilterBar
          activeCount={
            [
              filters.industry,
              mySectorsActive,
              filters.level,
              filters.city,
              filters.remote,
              onlySaved,
              searching,
            ].filter(Boolean).length
          }
          resetHref="/ofertas"
          onReset={() => {
            setQuery("");
            setOnlyMySectors(false);
          }}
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
          <FilterGroup label="Industria">
            <Chip
              href={hrefWith({ industry: undefined, mySectors: false })}
              scroll={false}
              pressed={!filters.industry && !mySectorsActive}
              onClick={mySectorsActive ? () => setOnlyMySectors(false) : undefined}
            >
              Todas
            </Chip>
            {showMySectorsToggle ? (
              <Chip pressed={mySectorsActive} onClick={() => setOnlyMySectors((prev) => !prev)}>
                Mis sectores
              </Chip>
            ) : null}
            {Object.entries(INDUSTRY_LABELS).map(([value, label]) => (
              <Chip
                key={value}
                href={hrefWith({ industry: value as Industry, mySectors: false })}
                scroll={false}
                pressed={filters.industry === value}
              >
                {label}
              </Chip>
            ))}
          </FilterGroup>
          <Chips<Level>
            label="Nivel"
            allLabel="Todos"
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
          <FilterGroup label="Guardadas">
            <Chip href={hrefWith({ saved: !onlySaved })} scroll={false} pressed={onlySaved}>
              Solo guardadas
            </Chip>
          </FilterGroup>
        </FilterBar>
      ) : null}

      {signedIn ? (
        <div className={styles.bannerSlot}>
          <SavedImportBanner onImported={saves.setAccountRefs} />
        </div>
      ) : null}

      <section
        className={styles.results}
        data-first={showFilters ? undefined : ""}
        aria-label="Resultados"
      >
        {mySectorsActive ? (
          <p className={styles.note}>
            Filtrando por tus sectores:{" "}
            {targetIndustries.map((i) => INDUSTRY_LABELS[i] ?? i).join(", ")}.
          </p>
        ) : null}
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

        {loadError ? (
          <Notice tone="alert">
            <span className={styles.alertInner}>
              <span>
                No hemos podido cargar las ofertas ahora mismo. Puede ser un fallo temporal;
                inténtalo de nuevo en unos segundos.
              </span>
              <Button
                variant="secondary"
                disabled={retrying}
                onClick={() => {
                  setRetrying(true);
                  window.location.reload();
                }}
              >
                {retrying ? "Reintentando…" : "Reintentar"}
              </Button>
            </span>
          </Notice>
        ) : onlySaved && !saves.ready ? (
          <p className={styles.note}>Buscando tus ofertas guardadas…</p>
        ) : shown.length === 0 ? (
          <EmptyState
            headingLevel="h2"
            title={
              onlySaved && saves.refs.size === 0 && !searching
                ? "Aún no has guardado ninguna oferta"
                : searching
                  ? "Nada coincide con tu búsqueda"
                  : filtered
                    ? "Ninguna oferta con esos filtros"
                    : "Aún no hay ofertas"
            }
            action={
              filtered || searching ? (
                emptyNoSaves ? (
                  <Link
                    href="/ofertas"
                    className={styles.reset}
                    onClick={() => {
                      setQuery("");
                      setOnlyMySectors(false);
                    }}
                  >
                    Quitar filtros
                  </Link>
                ) : (
                  <div className={styles.emptyFilterActions}>
                    <ButtonLink href={alertsHref} variant="primary">
                      Crear alerta para esta búsqueda
                    </ButtonLink>
                    <Link
                      href="/ofertas"
                      className={styles.reset}
                      onClick={() => {
                        setQuery("");
                        setOnlyMySectors(false);
                      }}
                    >
                      Quitar filtros
                    </Link>
                  </div>
                )
              ) : (
                <div className={styles.emptyActions}>
                  <ButtonLink href="/alertas" variant="primary">
                    Activar alertas
                  </ButtonLink>
                  <p className={styles.emptyLinks}>
                    <Link href="/empresas" className={styles.emptyLink}>
                      Explorar empresas
                    </Link>
                    <span aria-hidden="true" className={styles.emptyDot} />
                    <Link href="/calendario" className={styles.emptyLink}>
                      Ver calendario
                    </Link>
                  </p>
                </div>
              )
            }
          >
            {onlySaved && saves.refs.size === 0 && !searching
              ? "Pulsa «Guardar oferta» en cualquier oferta y la verás aquí."
              : searching
                ? "Prueba con otra palabra o borra la búsqueda."
                : onlySaved
                  ? signedIn
                    ? "Aquí solo salen las guardadas que siguen entre las ofertas recientes. Todas las demás están en Mi cuenta, en Guardadas."
                    : "Aquí solo salen las guardadas que siguen entre las ofertas recientes o que encajan con los filtros."
                  : filtered
                    ? "Prueba con menos filtros o quita la ciudad. Algunas industrias tienen pocas ofertas públicas."
                    : "La lista se actualiza una vez al día con fuentes oficiales. Activa las alertas para enterarte en cuanto entren nuevas vacantes."}
          </EmptyState>
        ) : (
          <>
            <div className={styles.listHead}>
              <p className={styles.count}>
                {postings.length >= pageSize && !searching && !onlySaved && !mySectorsActive
                  ? `Las ${pageSize} más recientes`
                  : `${shown.length} ${shown.length === 1 ? "oferta" : "ofertas"}`}
              </p>
              <div className={styles.listHeadActions}>
                <Link href={alertsHref} className={styles.alertLink}>
                  {hasSearchFilters
                    ? "Recibe avisos de esta búsqueda"
                    : "Activar alertas semanales"}
                </Link>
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
            </div>
            <ul className={density === "compact" ? styles.rows : styles.list}>
              {shown.map((p) => {
                const src = sourceLabel(p);
                const posted = formatPosted(p.posted_at);
                const company = matchCompany(p.company, companies);
                const where = [
                  p.city ?? p.location,
                  p.remote && !p.location?.toLowerCase().includes("remot") ? "Remoto" : null,
                ]
                  .filter(Boolean)
                  .join(", ");
                const fresh = now !== null && isNew(p, now);
                const adding = addingRef === p.source_url;
                const trackedStage = tracked.getPostingStage(p.source_url);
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
                        <p className={styles.rowCompany}>
                          <Firm name={p.company} company={company} />
                        </p>
                        <p className={styles.rowMeta}>
                          <span className={styles.metaLine}>
                            <span className={styles.metaItem}>{LEVELS[p.level] ?? p.level}</span>
                            {where ? <span className={styles.metaItem}>{where}</span> : null}
                          </span>
                          {fresh ? <Tag tone="success">Nueva</Tag> : null}
                        </p>
                        <div className={styles.rowActions}>
                          <SaveButton
                            posting={p}
                            saved={saves.refs.has(p.source_url)}
                            busy={saves.busy === p.source_url}
                            onToggle={saves.toggle}
                            short
                          />
                          {trackedStage ? (
                            <TrackedStatus
                              stage={trackedStage}
                              compact
                              contextLabel={`${p.title}, ${p.company}`}
                            />
                          ) : (
                            <Button
                              variant="secondary"
                              disabled={adding}
                              aria-busy={adding}
                              onClick={() => addToTracker(p)}
                            >
                              {adding ? "Añadiendo…" : "Añadir"}
                              <span className="sr-only">
                                {" "}
                                a candidaturas ({p.title}, {p.company})
                              </span>
                            </Button>
                          )}
                        </div>
                      </article>
                    </li>
                  );
                }
                return (
                  <li key={p.id} data-testid="posting">
                    <article className={styles.entry}>
                      <CompanyLogo name={p.company} logo={company?.logo ?? null} />
                      <div className={styles.entryMain}>
                        <h2 className={styles.entryTitle}>
                          <button type="button" className={styles.titleButton} onClick={openIt}>
                            {p.title}
                          </button>
                        </h2>
                        <p className={styles.entryFirm}>
                          <Firm name={p.company} company={company} />
                          {where ? <span className={styles.where}>{where}</span> : null}
                        </p>
                        <p className={styles.chipsRow}>
                          <span className={styles.metaLine}>
                            <span className={styles.metaItem}>{LEVELS[p.level] ?? p.level}</span>
                            <span className={styles.metaItem}>
                              {INDUSTRY_LABELS[p.industry] ?? INDUSTRY_LABELS.other}
                            </span>
                          </span>
                          {fresh ? <Tag tone="success">Nueva</Tag> : null}
                        </p>
                      </div>
                      <div className={styles.entryAction}>
                        <SaveButton
                          posting={p}
                          saved={saves.refs.has(p.source_url)}
                          busy={saves.busy === p.source_url}
                          onToggle={saves.toggle}
                        />
                        {trackedStage ? (
                          <TrackedStatus
                            stage={trackedStage}
                            contextLabel={`${p.title}, ${p.company}`}
                          />
                        ) : (
                          <Button
                            variant="secondary"
                            disabled={adding}
                            aria-busy={adding}
                            onClick={() => addToTracker(p)}
                          >
                            {adding ? "Añadiendo…" : "Añadir a candidaturas"}
                            <span className="sr-only">
                              {" "}
                              ({p.title}, {p.company})
                            </span>
                          </Button>
                        )}
                      </div>
                      <p className={styles.source}>
                        Fuente: {src.name}
                        {posted ? `, ${posted}` : ""}
                      </p>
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
            <div className={styles.detailFirm}>
              <CompanyLogo
                name={open.company}
                logo={matchCompany(open.company, companies)?.logo ?? null}
              />
              <Firm name={open.company} company={matchCompany(open.company, companies)} />
            </div>
            <p className={styles.metaLine}>
              <span className={styles.metaItem}>{LEVELS[open.level] ?? open.level}</span>
              <span className={styles.metaItem}>
                {INDUSTRY_LABELS[open.industry] ?? INDUSTRY_LABELS.other}
              </span>
              {open.remote ? <span className={styles.metaItem}>Remoto</span> : null}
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
                className={`${button.button} ${button.primary}`}
                href={open.source_url}
                target="_blank"
                rel="noopener noreferrer nofollow"
              >
                {isCompanyBoard(open)
                  ? "Solicitar en la web de la empresa"
                  : "Ver el anuncio original"}
                <span className="sr-only"> (se abre en otra pestaña)</span>
              </a>
              <SaveButton
                posting={open}
                saved={saves.refs.has(open.source_url)}
                busy={saves.busy === open.source_url}
                onToggle={saves.toggle}
              />
              {openTrackedStage ? (
                <TrackedStatus
                  stage={openTrackedStage}
                  contextLabel={`${open.title}, ${open.company}`}
                />
              ) : (
                <Button
                  variant="secondary"
                  disabled={addingRef === open.source_url}
                  aria-busy={addingRef === open.source_url}
                  onClick={() => addToTracker(open)}
                >
                  {addingRef === open.source_url ? "Añadiendo…" : "Añadir a candidaturas"}
                </Button>
              )}
            </div>
          </div>
        ) : null}
      </Dialog>
    </>
  );
}
