"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { EmptyArt } from "@/components/art";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar, SearchField } from "@/components/ui/FilterBar";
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
  note: string;
  checked: string;
  checkedLabel: string;
};

/** Host of the link without "www.", so people see where they are going. */
function domain(url: string): string {
  if (url.startsWith("/")) return "esta web";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

type Props = {
  cards: ResourceCard[];
  emptyText: string;
  filters?: ReactNode;
  activeFilters?: number;
  resetHref?: string;
};

type State = { q: string; onlySaved: boolean };
type Change = (patch: Partial<State>) => void;

/** Controlled view: the URL connector below (or a no-op before hydration) owns q and onlySaved. */
function ResourceView({
  cards,
  emptyText,
  filters,
  activeFilters = 0,
  resetHref,
  state,
  onChange,
  onClearAll,
}: Props & { state: State; onChange: Change; onClearAll: () => void }) {
  const { saved, toggle } = useSaved();
  const { q, onlySaved } = state;
  const mine = cards.filter((c) => saved.includes(`r:${c.id}`)).length;
  const term = q.trim().toLowerCase();
  const shown = cards.filter(
    (c) =>
      (!onlySaved || saved.includes(`r:${c.id}`)) &&
      (!term ||
        `${c.title} ${c.publisher} ${c.note} ${c.industries} ${c.typeLabel}`
          .toLowerCase()
          .includes(term)),
  );
  const totalActive = activeFilters + Number(Boolean(term)) + Number(onlySaved);

  return (
    <div className={styles.root}>
      <FilterBar
        landmark={filters ? "navigation" : "region"}
        activeCount={totalActive}
        resetHref={activeFilters > 0 ? resetHref : undefined}
        onReset={() => onChange({ q: "", onlySaved: false })}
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
        {filters}
      </FilterBar>
      <p className={styles.status} aria-live="polite">
        Mostrando {shown.length} de {cards.length} recursos
      </p>

      {cards.length === 0 ? (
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

/** Starts from the URL (`?q=&guardados=1`) and writes every change back to it. */
function ResourceUrl(props: Props) {
  const router = useRouter();
  const { get, set } = useFilterParams();
  const [state, setState] = useState<State>(() => ({
    q: get("q") ?? "",
    onlySaved: get("guardados") === "1",
  }));

  // Typing waits a moment before it touches the URL.
  useEffect(() => {
    const t = setTimeout(() => set({ q: state.q.trim() ? state.q : null }), 250);
    return () => clearTimeout(t);
  }, [state.q, set]);

  const onChange: Change = (patch) => {
    setState((prev) => ({ ...prev, ...patch }));
    if (patch.q === "") set({ q: null });
    if (patch.onlySaved !== undefined) set({ guardados: patch.onlySaved ? "1" : null });
  };

  const onClearAll = () => {
    onChange({ q: "", onlySaved: false });
    if ((props.activeFilters ?? 0) > 0 && props.resetHref) {
      router.push(props.resetHref, { scroll: false });
    }
  };

  return <ResourceView {...props} state={state} onChange={onChange} onClearAll={onClearAll} />;
}

/**
 * Search, saved-only filter and save buttons over the (server-filtered) resource cards.
 * `filters` are the server-rendered chip groups (links), shown inside the same FilterBar.
 * State lives in the URL; the Suspense fallback is the same list unfiltered, so the resources stay
 * in the static HTML.
 */
export function ResourceLibrary(props: Props) {
  return (
    <Suspense
      fallback={
        <ResourceView
          {...props}
          state={{ q: "", onlySaved: false }}
          onChange={() => {}}
          onClearAll={() => {}}
        />
      }
    >
      <ResourceUrl {...props} />
    </Suspense>
  );
}
