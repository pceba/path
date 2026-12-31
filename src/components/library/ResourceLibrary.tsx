"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { EmptyArt } from "@/components/art";
import {
  Button,
  Chip,
  EmptyState,
  FilterBar,
  FilterGroup,
  ROUTES,
  SearchField,
  useFilterParams,
} from "@/components/ui";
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

/** Filter URL that keeps the other filter. A null value clears that filter. */
function filterHref(base: string, industria: string | null, tipo: ResourceType | null): string {
  const q = new URLSearchParams();
  if (industria) q.set("industria", industria);
  if (tipo) q.set("tipo", tipo);
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}

type Props = {
  cards: ResourceCard[];
  emptyText: string;
  industries: readonly IndustryOption[];
  resourceTypes: readonly ResourceTypeOption[];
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
  resetHref = ROUTES.resources,
  state,
  onChange,
  onClearAll,
}: Props & { state: State; onChange: Change; onClearAll: () => void }) {
  const { saved, toggle } = useSaved();
  const { industria, tipo, q, onlySaved } = state;

  const matching = cards.filter(
    (c) => (!industria || c.industrySlugs.includes(industria)) && (!tipo || c.type === tipo),
  );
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
  const activeFilters = Number(Boolean(industria)) + Number(Boolean(tipo));
  const totalActive = activeFilters + Number(Boolean(term)) + Number(onlySaved);

  return (
    <div className={styles.root}>
      <FilterBar
        landmark="navigation"
        activeCount={totalActive}
        resetHref={activeFilters > 0 ? resetHref : undefined}
        clientReset
        onReset={onClearAll}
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
        <FilterGroup label="Industria">
          <Chip
            href={filterHref(resetHref, null, tipo)}
            scroll={false}
            pressed={!industria}
            onClick={() => onChange({ industria: null })}
          >
            Todas
          </Chip>
          {industries.map((i) => (
            <Chip
              key={i.slug}
              href={filterHref(resetHref, i.slug, tipo)}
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
            href={filterHref(resetHref, industria, null)}
            scroll={false}
            pressed={!tipo}
            onClick={() => onChange({ tipo: null })}
          >
            Todos
          </Chip>
          {resourceTypes.map((t) => (
            <Chip
              key={t.slug}
              href={filterHref(resetHref, industria, t.slug)}
              scroll={false}
              pressed={tipo === t.slug}
              onClick={() => onChange({ tipo: t.slug })}
            >
              {t.label}
            </Chip>
          ))}
        </FilterGroup>
      </FilterBar>
      <p className={styles.status} aria-live="polite">
        Mostrando {shown.length} de {matching.length} recursos
      </p>

      {matching.length === 0 ? (
        <EmptyState title="Sin recursos" compact live>
          {emptyText}
        </EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState
          title="Nada que mostrar"
          illustration={onlySaved && !term ? <EmptyArt kind="saved" /> : undefined}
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
  const { get, set } = useFilterParams();
  const [state, setState] = useState<State>(() => {
    const rawIndustria = get("industria");
    const rawTipo = get("tipo");
    return {
      industria: props.industries.find((i) => i.slug === rawIndustria)?.slug ?? null,
      tipo: props.resourceTypes.find((t) => t.slug === rawTipo)?.slug ?? null,
      q: get("q") ?? "",
      onlySaved: get("guardados") === "1",
    };
  });

  // Typing waits a moment before it touches the URL.
  useEffect(() => {
    const t = setTimeout(() => set({ q: state.q.trim() ? state.q : null }), 250);
    return () => clearTimeout(t);
  }, [state.q, set]);

  const onChange: Change = (patch) => {
    const next: State = { ...state, ...patch };
    setState(next);
    if (patch.industria !== undefined || patch.tipo !== undefined) {
      set({
        industria: next.industria,
        tipo: next.tipo,
        q: next.q.trim() ? next.q : null,
        guardados: next.onlySaved ? "1" : null,
      });
    } else {
      if (patch.q === "") set({ q: null });
      if (patch.onlySaved !== undefined) set({ guardados: patch.onlySaved ? "1" : null });
    }
  };

  const onClearAll = () => {
    setState(EMPTY_STATE);
    set({ industria: null, tipo: null, q: null, guardados: null });
  };

  return <ResourceView {...props} state={state} onChange={onChange} onClearAll={onClearAll} />;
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
        <ResourceView {...props} state={EMPTY_STATE} onChange={() => {}} onClearAll={() => {}} />
      }
    >
      <ResourceUrl {...props} />
    </Suspense>
  );
}
