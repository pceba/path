"use client";

import { Suspense, useState } from "react";
import { Chip, FilterBar, FilterGroup, useFilterParams } from "@/components/ui";
import { useHydrated } from "@/lib/browser/use-hydrated";
import {
  filterEvents,
  filterHref,
  parseEventFilters,
  statusOf,
  todayInSpain,
} from "@/lib/events/events";
import { FORMAT_LABELS, FORMATS, type CareerEvent, type EventFilters } from "@/lib/events/types";
import type { IndustrySlug } from "../../../content/catalog";
import { EventList } from "./EventList";

type IndustryOption = { slug: IndustrySlug; title: string };

type Props = {
  events: CareerEvent[];
  cities: string[];
  industries: readonly IndustryOption[];
  initialToday: string;
  exportClassName?: string;
};

const EMPTY_FILTERS: EventFilters = { industria: null, ciudad: null, formato: null };

function EventsView({
  events,
  cities,
  industries,
  today,
  exportClassName,
  filters,
  onToggle,
  onWithout,
  onClear,
}: Omit<Props, "initialToday"> & {
  today: string;
  filters: EventFilters;
  onToggle?: <K extends keyof EventFilters>(key: K, value: EventFilters[K]) => void;
  onWithout?: (key: keyof EventFilters) => void;
  onClear?: () => void;
}) {
  const rows = filterEvents(events, filters);
  const activeCount = Object.values(filters).filter(Boolean).length;
  const activeIndustry = filters.industria
    ? industries.find((i) => i.slug === filters.industria)
    : undefined;
  const icsSlug = filters.industria ?? "todas";
  const icsLabel = activeIndustry
    ? `Descargar calendario (.ics) de ${activeIndustry.title}`
    : "Descargar calendario (.ics) de todos los próximos";

  const toggleHref = <K extends keyof EventFilters>(key: K, value: EventFilters[K]): string =>
    filterHref({ ...filters, [key]: filters[key] === value ? null : value });
  const withoutHref = (key: keyof EventFilters): string => filterHref({ ...filters, [key]: null });

  return (
    <>
      <FilterBar label="Filtros" landmark="navigation" activeCount={activeCount}>
        <FilterGroup label="Industria">
          <Chip
            href={withoutHref("industria")}
            pressed={filters.industria === null}
            scroll={false}
            onClick={onWithout ? () => onWithout("industria") : undefined}
          >
            Todas
          </Chip>
          {industries.map((i) => (
            <Chip
              key={i.slug}
              href={toggleHref("industria", i.slug)}
              pressed={filters.industria === i.slug}
              scroll={false}
              onClick={onToggle ? () => onToggle("industria", i.slug) : undefined}
            >
              {i.title}
            </Chip>
          ))}
        </FilterGroup>
        <FilterGroup label="Ciudad">
          <Chip
            href={withoutHref("ciudad")}
            pressed={filters.ciudad === null}
            scroll={false}
            onClick={onWithout ? () => onWithout("ciudad") : undefined}
          >
            Todas
          </Chip>
          {cities.map((c) => (
            <Chip
              key={c}
              href={toggleHref("ciudad", c)}
              pressed={filters.ciudad === c}
              scroll={false}
              onClick={onToggle ? () => onToggle("ciudad", c) : undefined}
            >
              {c}
            </Chip>
          ))}
        </FilterGroup>
        <FilterGroup label="Formato">
          <Chip
            href={withoutHref("formato")}
            pressed={filters.formato === null}
            scroll={false}
            onClick={onWithout ? () => onWithout("formato") : undefined}
          >
            Todos
          </Chip>
          {FORMATS.map((f) => (
            <Chip
              key={f}
              href={toggleHref("formato", f)}
              pressed={filters.formato === f}
              scroll={false}
              onClick={onToggle ? () => onToggle("formato", f) : undefined}
            >
              {FORMAT_LABELS[f]}
            </Chip>
          ))}
        </FilterGroup>
      </FilterBar>
      <p className={exportClassName}>
        <a href={`/eventos/ics/industria/${icsSlug}`} download={`path-eventos-${icsSlug}.ics`}>
          {icsLabel}
        </a>
      </p>
      <EventList
        events={rows}
        statusOf={(e) => statusOf(e, today)}
        clearHref="/eventos"
        onClear={onClear}
      />
    </>
  );
}

function EventsUrl(props: Props) {
  const { get, set } = useFilterParams();
  const hydrated = useHydrated();
  const today = hydrated ? todayInSpain() : props.initialToday;

  const [filters, setFilters] = useState<EventFilters>(() =>
    parseEventFilters(
      {
        industria: get("industria") ?? undefined,
        ciudad: get("ciudad") ?? undefined,
        formato: get("formato") ?? undefined,
      },
      props.events,
    ),
  );

  const apply = (next: EventFilters) => {
    setFilters(next);
    set({
      industria: next.industria,
      ciudad: next.ciudad,
      formato: next.formato,
    });
  };

  return (
    <EventsView
      events={props.events}
      cities={props.cities}
      industries={props.industries}
      exportClassName={props.exportClassName}
      today={today}
      filters={filters}
      onToggle={(key, value) => apply({ ...filters, [key]: filters[key] === value ? null : value })}
      onWithout={(key) => apply({ ...filters, [key]: null })}
      onClear={() => apply(EMPTY_FILTERS)}
    />
  );
}

/**
 * Client-filtered event directory synced with `?industria=`, `?ciudad=`, and `?formato=`.
 * Wrapped in `<Suspense>` with the full unfiltered list as fallback so `/eventos` prerenders
 * statically, and recomputes `todayInSpain()` after hydration so past/upcoming badges stay fresh.
 */
export function EventsCatalog(props: Props) {
  return (
    <Suspense
      fallback={
        <EventsView
          events={props.events}
          cities={props.cities}
          industries={props.industries}
          exportClassName={props.exportClassName}
          today={props.initialToday}
          filters={EMPTY_FILTERS}
        />
      }
    >
      <EventsUrl {...props} />
    </Suspense>
  );
}
