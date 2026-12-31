"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { EmptyArt } from "@/components/art";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar, FilterGroup, SearchField } from "@/components/ui/FilterBar";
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
  filters?: ReactNode;
  serverFilters?: ResourceServerFilters;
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
  serverFilters,
  activeFilters = 0,
  resetHref,
  state,
  onChange,
  onReset,
  onClearAll,
}: Props & { state: State; onChange: Change; onReset: () => void; onClearAll: () => void }) {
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
  const renderedFilters = serverFilters ? (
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
        resetHref={activeFilters > 0 ? resetHref : undefined}
        onReset={onReset}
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
        Mostrando {shown.length} de {cards.length} recursos
      </p>

      {cards.length === 0 ? (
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
  const urlQ = get("q") ?? "";
  const urlOnlySaved = get("guardados") === "1";

  const [state, setState] = useState<State>(() => ({
    q: urlQ,
    onlySaved: urlOnlySaved,
  }));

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
    const qChanged = normalizedUrlQ !== lastWrittenQRef.current;
    const savedChanged = urlOnlySaved !== lastWrittenOnlySavedRef.current;
    if (!qChanged && !savedChanged) return;

    if (qChanged) {
      cancelDebounce();
      lastWrittenQRef.current = normalizedUrlQ;
    }
    if (savedChanged) {
      lastWrittenOnlySavedRef.current = urlOnlySaved;
    }
    setState((prev) => ({
      q: qChanged ? urlQ : prev.q,
      onlySaved: savedChanged ? urlOnlySaved : prev.onlySaved,
    }));
  }, [urlQ, urlOnlySaved, cancelDebounce]);

  const onChange: Change = (patch) => {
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

  const hasServerReset = (props.activeFilters ?? 0) > 0 && Boolean(props.resetHref);

  const clearClientState = (updateUrl: boolean) => {
    cancelDebounce();
    lastWrittenQRef.current = "";
    lastWrittenOnlySavedRef.current = false;
    setState({ q: "", onlySaved: false });
    if (updateUrl) {
      set({ q: null, guardados: null });
    }
  };

  const onReset = () => {
    clearClientState(!hasServerReset);
  };

  const onClearAll = () => {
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
          serverFilters={undefined}
          state={{ q: "", onlySaved: false }}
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
