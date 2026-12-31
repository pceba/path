"use client";

import type { StaticImageData } from "next/image";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar, FilterGroup, SearchField } from "@/components/ui/FilterBar";
import { useFilterParams } from "@/components/ui/useFilterParams";
import { EmptyArt } from "@/components/art";
import { useSaved } from "./saved";
import { LibraryEntry } from "./Entry";
import styles from "./library.module.css";

export type PrepCard = {
  slug: string;
  href: string;
  title: string;
  summary: string;
  /** Industry slugs it applies to. */
  industries: string[];
  /** Printable "where it is used" line. */
  where: string;
  ready: boolean;
  photo?: StaticImageData;
};

type Props = {
  cards: PrepCard[];
  industries: { slug: string; title: string }[];
};

type State = { industry: string | null; q: string; onlySaved: boolean };
type Change = (patch: Partial<State>) => void;

/** The view is controlled: the URL connector below (or a no-op before hydration) owns the state. */
function PrepView({
  cards,
  industries,
  state,
  onChange,
}: Props & { state: State; onChange: Change }) {
  const { saved, toggle } = useSaved();
  const { industry, q, onlySaved } = state;
  const mine = cards.filter((c) => saved.includes(`p:${c.slug}`)).length;
  const term = q.trim().toLowerCase();
  const shown = cards.filter(
    (c) =>
      (!industry || c.industries.includes(industry)) &&
      (!onlySaved || saved.includes(`p:${c.slug}`)) &&
      (!term || `${c.title} ${c.summary} ${c.where}`.toLowerCase().includes(term)),
  );

  return (
    <div className={styles.root}>
      <FilterBar
        activeCount={Number(Boolean(industry)) + Number(Boolean(term)) + Number(onlySaved)}
        onReset={() => onChange({ industry: null, q: "", onlySaved: false })}
        search={
          <SearchField
            label="Buscar guías"
            value={q}
            placeholder="Buscar una guía"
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
          <Chip pressed={industry === null} onClick={() => onChange({ industry: null })}>
            Todas
          </Chip>
          {industries.map((i) => (
            <Chip
              key={i.slug}
              pressed={industry === i.slug}
              onClick={() => onChange({ industry: industry === i.slug ? null : i.slug })}
            >
              {i.title}
            </Chip>
          ))}
        </FilterGroup>
      </FilterBar>
      <p className={styles.status} aria-live="polite">
        Mostrando {shown.length} de {cards.length} guías
      </p>
      {shown.length === 0 ? (
        <EmptyState
          title="Nada que mostrar"
          illustration={onlySaved && !term && !industry ? <EmptyArt kind="saved" /> : undefined}
          compact
          live
          action={
            term || industry || onlySaved ? (
              <Button
                variant="secondary"
                onClick={() => onChange({ industry: null, q: "", onlySaved: false })}
              >
                Ver todas las guías
              </Button>
            ) : undefined
          }
        >
          {onlySaved && !term && !industry
            ? "Aún no has guardado ninguna guía. Usa «Guardar» en cualquier tarjeta."
            : "Ninguna guía coincide con tu búsqueda."}
        </EmptyState>
      ) : (
        <ul className={styles.list}>
          {shown.map((g) => {
            const isSaved = saved.includes(`p:${g.slug}`);
            return (
              <li key={g.slug}>
                <LibraryEntry
                  headingLevel="h3"
                  photo={g.photo}
                  action={
                    <Chip
                      pressed={isSaved}
                      ariaLabel={`${isSaved ? "Quitar de guardados" : "Guardar"}: ${g.title}`}
                      onClick={() => toggle(`p:${g.slug}`)}
                    >
                      {isSaved ? "Guardado" : "Guardar"}
                    </Chip>
                  }
                  title={<Link href={g.href}>{g.title}</Link>}
                  meta={g.where}
                >
                  {g.summary}
                </LibraryEntry>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Starts from the URL (`?industria=&q=&guardados=1`) and writes every change back to it. */
function PrepUrl(props: Props) {
  const { get, set } = useFilterParams();
  const [state, setState] = useState<State>(() => ({
    industry: get("industria"),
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
    if ("industry" in patch) set({ industria: patch.industry ?? null });
    if (patch.q === "") set({ q: null });
    if (patch.onlySaved !== undefined) set({ guardados: patch.onlySaved ? "1" : null });
  };

  return <PrepView {...props} state={state} onChange={onChange} />;
}

/**
 * Search, industry chips and saved-only filter over the preparation guides. State lives in the URL;
 * the Suspense fallback is the same list unfiltered, so the guides are in the static HTML.
 */
export function PrepLibrary(props: Props) {
  return (
    <Suspense
      fallback={
        <PrepView
          {...props}
          state={{ industry: null, q: "", onlySaved: false }}
          onChange={() => {}}
        />
      }
    >
      <PrepUrl {...props} />
    </Suspense>
  );
}
