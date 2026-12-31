"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar, FilterGroup, SearchField } from "@/components/ui/FilterBar";
import { ROUTES } from "@/components/ui/site-data";
import { useFilterParams } from "@/components/ui/useFilterParams";
import type { ResourceType } from "../../../content/catalog";
import { TypeIcon } from "./TypeIcon";
import { useSaved } from "./saved";
import { LibraryEntry } from "./Entry";
import styles from "./library.module.css";

/** Serializable card data, built on the server. */
export type ResourceCard = {
  id: string;
  title: string;
  url: string;
  type: ResourceType;
  typeLabel: string;
  publisher: string;
  industries: string;
  industrySlugs: readonly string[];
  note: string;
  checked: string;
  checkedLabel: string;
};

type IndustryOption = { slug: string; title: string };
type ResourceTypeOption = { slug: ResourceType; label: string };

/** Host of the link without "www.", so people see where they are going. */
function domain(url: string): string {
  if (url.startsWith("/")) return "esta web";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export type ResourceServerFilters = {
  basePath: string;
  industry: string | null;
  type: string | null;
  industries: readonly { slug: string; title: string }[];
  types: readonly { slug: string; label: string }[];
};

function buildResourceFilterHref(
  basePath: string,
  industry: string | null,
  type: string | null,
  q: string,
  onlySaved: boolean,
): string {
  const params = new URLSearchParams();
  if (industry) params.set("industria", industry);
  if (type) params.set("tipo", type);
  if (q.trim()) params.set("q", q);
  if (onlySaved) params.set("guardados", "1");
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

type Props = {
  cards: ResourceCard[];
  emptyText: string;
  industries?: readonly IndustryOption[];
  resourceTypes?: readonly ResourceTypeOption[];
  filters?: ReactNode;
  serverFilters?: ResourceServerFilters;
  activeFilters?: number;
  resetHref?: string;
};

type State = {
  industria: string | null;
  tipo: ResourceType | null;
  q: string;
  onlySaved: boolean;
};
type Change = (patch: Partial<State>) => void;

const EMPTY_STATE: State = { industria: null, tipo: null, q: "", onlySaved: false };

/** Controlled view: the URL connector below (or a no-op before hydration) owns all filter state. */
function ResourceView({
  cards,
  emptyText,
  industries,
  resourceTypes,
  filters,
  serverFilters,
  activeFilters = 0,
  resetHref,
  state,
  onChange,
  onReset,
  onClearAll,
}: Props & { state: State; onChange: Change; onReset: () => void; onClearAll: () => void }) {
  const { saved, toggle } = useSaved();
  const { industria, tipo, q, onlySaved } = state;
  const clientFiltered = Boolean(industries && resourceTypes);
  const effectiveResetHref = resetHref ?? ROUTES.resources;

  const matching = clientFiltered
    ? cards.filter(
        (c) => (!industria || c.industrySlugs.includes(industria)) && (!tipo || c.type === tipo),
      )
    : cards;
  const mine = matching.filter((c) => saved.includes(`r:${c.id}`)).length;
  const term = q.trim().toLowerCase();
  const shown = matching.filter(
    (c) =>
      (!onlySaved || saved.includes(`r:${c.id}`)) &&
      (!term ||
        `${c.title} ${c.publisher} ${c.note} ${c.industries} ${c.typeLabel}`
          .toLowerCase()
          .includes(term)),
  );
  const effectiveActiveFilters = clientFiltered
    ? Number(Boolean(industria)) + Number(Boolean(tipo))
    : activeFilters;
  const totalActive = effectiveActiveFilters + Number(Boolean(term)) + Number(onlySaved);

  const renderedFilters = clientFiltered ? (
    <>
      <FilterGroup label="Industria">
        <Chip
          href={buildResourceFilterHref(effectiveResetHref, null, tipo, q, onlySaved)}
          scroll={false}
          pressed={!industria}
          onClick={() => onChange({ industria: null })}
        >
          Todas
        </Chip>
        {industries!.map((i) => (
          <Chip
            key={i.slug}
            href={buildResourceFilterHref(effectiveResetHref, i.slug, tipo, q, onlySaved)}
            scroll={false}
            pressed={industria === i.slug}
            onClick={() => onChange({ industria: i.slug })}
          >
            {i.title}
          </Chip>
        ))}
      </FilterGroup>
      <FilterGroup label="Tipo">
        <Chip
          href={buildResourceFilterHref(effectiveResetHref, industria, null, q, onlySaved)}
          scroll={false}
          pressed={!tipo}
          onClick={() => onChange({ tipo: null })}
        >
          Todos
        </Chip>
        {resourceTypes!.map((t) => (
          <Chip
            key={t.slug}
            href={buildResourceFilterHref(effectiveResetHref, industria, t.slug, q, onlySaved)}
            scroll={false}
            pressed={tipo === t.slug}
            onClick={() => onChange({ tipo: t.slug })}
          >
            {t.label}
          </Chip>
        ))}
      </FilterGroup>
    </>
  ) : serverFilters ? (
    <>
      <FilterGroup label="Industria">
        <Chip
          href={buildResourceFilterHref(
            serverFilters.basePath,
            null,
            serverFilters.type,
            q,
            onlySaved,
          )}
          scroll={false}
          pressed={!serverFilters.industry}
        >
          Todas
        </Chip>
        {serverFilters.industries.map((i) => (
          <Chip
            key={i.slug}
            href={buildResourceFilterHref(
              serverFilters.basePath,
              i.slug,
              serverFilters.type,
              q,
              onlySaved,
            )}
            scroll={false}
            pressed={serverFilters.industry === i.slug}
          >
            {i.title}
          </Chip>
        ))}
      </FilterGroup>
      <FilterGroup label="Tipo">
        <Chip
          href={buildResourceFilterHref(
            serverFilters.basePath,
            serverFilters.industry,
            null,
            q,
            onlySaved,
          )}
          scroll={false}
          pressed={!serverFilters.type}
        >
          Todos
        </Chip>
        {serverFilters.types.map((t) => (
          <Chip
            key={t.slug}
            href={buildResourceFilterHref(
              serverFilters.basePath,
              serverFilters.industry,
              t.slug,
              q,
              onlySaved,
            )}
            scroll={false}
            pressed={serverFilters.type === t.slug}
          >
            {t.label}
          </Chip>
        ))}
      </FilterGroup>
    </>
  ) : (
    filters
  );

  return (
    <div className={styles.root}>
      <FilterBar
        landmark={renderedFilters ? "navigation" : "region"}
        activeCount={totalActive}
        resetHref={effectiveActiveFilters > 0 ? effectiveResetHref : undefined}
        clientReset={clientFiltered}
        onReset={clientFiltered ? onClearAll : onReset}
        search={
          <SearchField
            label="Buscar recursos"
            value={q}
            placeholder="Buscar por título, editor o tema"
            onChange={(v) => onChange({ q: v })}
          />
        }
        extras={
          <Chip
            pressed={onlySaved}
            count={mine}
            onClick={() => onChange({ onlySaved: !onlySaved })}
          >
            Guardados
          </Chip>
        }
      >
        {renderedFilters}
      </FilterBar>
      <p className={styles.status} aria-live="polite">
        Mostrando {shown.length} de {matching.length} recursos
      </p>

      {matching.length === 0 ? (
        <EmptyState
          title="Sin recursos"
          compact
          live
          action={
            totalActive > 0 ? (
              <Button variant="secondary" onClick={onClearAll}>
                Quitar filtros
              </Button>
            ) : undefined
          }
        >
          {emptyText}
        </EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState
          title="Nada que mostrar"
          compact
          live
          action={
            totalActive > 0 ? (
              <Button variant="secondary" onClick={onClearAll}>
                Quitar filtros
              </Button>
            ) : undefined
          }
        >
          {onlySaved && !term
            ? "Aún no has guardado ningún recurso. Usa «Guardar» en cualquier tarjeta."
            : "Ningún recurso coincide con tu búsqueda."}
        </EmptyState>
      ) : (
        <ul className={styles.list}>
          {shown.map((r) => {
            const internal = r.url.startsWith("/");
            const isSaved = saved.includes(`r:${r.id}`);
            return (
              <li key={r.id}>
                <LibraryEntry
                  eyebrow={
                    <span className={styles.type}>
                      <TypeIcon type={r.type} className={styles.icon} />
                      {r.typeLabel}
                    </span>
                  }
                  action={
                    <Chip
                      pressed={isSaved}
                      ariaLabel={`${isSaved ? "Quitar de guardados" : "Guardar"}: ${r.title}`}
                      onClick={() => toggle(`r:${r.id}`)}
                    >
                      {isSaved ? "Guardado" : "Guardar"}
                    </Chip>
                  }
                  title={
                    internal ? (
                      <Link href={r.url}>{r.title}</Link>
                    ) : (
                      <a href={r.url} rel="noopener noreferrer" target="_blank">
                        {r.title}
                        <span className="sr-only"> (se abre en otra pestaña)</span>
                      </a>
                    )
                  }
                  meta={
                    <>
                      <p className={styles.line}>
                        {r.publisher}, <span className={styles.domain}>{domain(r.url)}</span>
                      </p>
                      {r.industries ? <p className={styles.line}>{r.industries}</p> : null}
                      <p className={styles.line}>
                        Revisado el <time dateTime={r.checked}>{r.checkedLabel}</time>
                      </p>
                    </>
                  }
                >
                  {r.note}
                </LibraryEntry>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Starts from the URL (`?industria=&tipo=&q=&guardados=1`) and writes every change back to it. */
function ResourceUrl(props: Props) {
  const router = useRouter();
  const { get, set } = useFilterParams();
  const clientFiltered = Boolean(props.industries && props.resourceTypes);

  const rawIndustria = get("industria");
  const rawTipo = get("tipo");
  const urlIndustria = clientFiltered
    ? (props.industries?.find((i) => i.slug === rawIndustria)?.slug ?? null)
    : null;
  const urlTipo = clientFiltered
    ? (props.resourceTypes?.find((t) => t.slug === rawTipo)?.slug ?? null)
    : null;
  const urlQ = get("q") ?? "";
  const urlOnlySaved = get("guardados") === "1";

  const [state, setState] = useState<State>(() => ({
    industria: urlIndustria,
    tipo: urlTipo,
    q: urlQ,
    onlySaved: urlOnlySaved,
  }));

  const lastWrittenIndustriaRef = useRef<string | null>(urlIndustria);
  const lastWrittenTipoRef = useRef<ResourceType | null>(urlTipo);
  const lastWrittenQRef = useRef<string>(urlQ.trim() ? urlQ : "");
  const lastWrittenOnlySavedRef = useRef<boolean>(urlOnlySaved);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelDebounce = useCallback(() => {
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
  }, []);

  useEffect(() => cancelDebounce, [cancelDebounce]);

  useEffect(() => {
    const normalizedUrlQ = urlQ.trim() ? urlQ : "";
    const industriaChanged = urlIndustria !== lastWrittenIndustriaRef.current;
    const tipoChanged = urlTipo !== lastWrittenTipoRef.current;
    const qChanged = normalizedUrlQ !== lastWrittenQRef.current;
    const savedChanged = urlOnlySaved !== lastWrittenOnlySavedRef.current;
    if (!industriaChanged && !tipoChanged && !qChanged && !savedChanged) return;

    if (industriaChanged) lastWrittenIndustriaRef.current = urlIndustria;
    if (tipoChanged) lastWrittenTipoRef.current = urlTipo;
    if (qChanged) {
      cancelDebounce();
      lastWrittenQRef.current = normalizedUrlQ;
    }
    if (savedChanged) {
      lastWrittenOnlySavedRef.current = urlOnlySaved;
    }
    setState((prev) => ({
      industria: industriaChanged ? urlIndustria : prev.industria,
      tipo: tipoChanged ? urlTipo : prev.tipo,
      q: qChanged ? urlQ : prev.q,
      onlySaved: savedChanged ? urlOnlySaved : prev.onlySaved,
    }));
  }, [urlIndustria, urlTipo, urlQ, urlOnlySaved, cancelDebounce]);

  const onChange: Change = (patch) => {
    if (patch.industria !== undefined || patch.tipo !== undefined) {
      const next: State = { ...state, ...patch };
      const normalizedQ = next.q.trim() ? next.q : "";
      cancelDebounce();
      lastWrittenIndustriaRef.current = next.industria;
      lastWrittenTipoRef.current = next.tipo;
      lastWrittenQRef.current = normalizedQ;
      lastWrittenOnlySavedRef.current = next.onlySaved;
      setState(next);
      set(
        {
          industria: next.industria,
          tipo: next.tipo,
          q: normalizedQ || null,
          guardados: next.onlySaved ? "1" : null,
        },
        { history: "push" },
      );
      return;
    }

    setState((prev) => ({ ...prev, ...patch }));
    if (patch.q !== undefined) {
      cancelDebounce();
      const normalized = patch.q.trim() ? patch.q : "";
      if (normalized === "") {
        lastWrittenQRef.current = "";
        set({ q: null });
      } else {
        debounceRef.current = setTimeout(() => {
          debounceRef.current = null;
          lastWrittenQRef.current = normalized;
          set({ q: normalized });
        }, 250);
      }
    }
    if (patch.onlySaved !== undefined) {
      lastWrittenOnlySavedRef.current = patch.onlySaved;
      set({ guardados: patch.onlySaved ? "1" : null });
    }
  };

  const hasServerReset =
    !clientFiltered && (props.activeFilters ?? 0) > 0 && Boolean(props.resetHref);

  const clearClientState = (updateUrl: boolean) => {
    cancelDebounce();
    lastWrittenIndustriaRef.current = null;
    lastWrittenTipoRef.current = null;
    lastWrittenQRef.current = "";
    lastWrittenOnlySavedRef.current = false;
    setState(EMPTY_STATE);
    if (updateUrl) {
      set({ q: null, guardados: null });
    }
  };

  const onReset = () => {
    clearClientState(!hasServerReset);
  };

  const onClearAll = () => {
    if (clientFiltered) {
      cancelDebounce();
      lastWrittenIndustriaRef.current = null;
      lastWrittenTipoRef.current = null;
      lastWrittenQRef.current = "";
      lastWrittenOnlySavedRef.current = false;
      setState(EMPTY_STATE);
      set({ industria: null, tipo: null, q: null, guardados: null }, { history: "push" });
      return;
    }
    clearClientState(!hasServerReset);
    if (hasServerReset && props.resetHref) {
      router.push(props.resetHref, { scroll: false });
    }
  };

  return (
    <ResourceView
      {...props}
      state={state}
      onChange={onChange}
      onReset={onReset}
      onClearAll={onClearAll}
    />
  );
}

/**
 * Industry, type, search, and saved-only filters over the static resource catalog.
 * State lives in the URL via `useFilterParams`; the Suspense fallback renders the complete
 * unfiltered list so the resources stay in the static HTML.
 */
export function ResourceLibrary(props: Props) {
  return (
    <Suspense
      fallback={
        <ResourceView
          {...props}
          serverFilters={undefined}
          state={EMPTY_STATE}
          onChange={() => {}}
          onReset={() => {}}
          onClearAll={() => {}}
        />
      }
    >
      <ResourceUrl {...props} />
    </Suspense>
  );
}
