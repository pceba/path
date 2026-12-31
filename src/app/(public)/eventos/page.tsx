import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import { EventList } from "@/components/events/EventList";
import { Chip } from "@/components/ui/Chip";
import { Colophon } from "@/components/ui/Colophon";
import { FilterBar, FilterGroup } from "@/components/ui/FilterBar";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { SourceList } from "@/components/ui/SourceList";
import { ReviewedBy } from "@/components/ui/Sources";
import {
  citiesOf,
  filterEvents,
  filterHref,
  parseEventFilters,
  statusOf,
  todayInSpain,
} from "@/lib/events/events";
import { loadEvents } from "@/lib/events/load";
import { FORMAT_LABELS, FORMATS, type EventFilters } from "@/lib/events/types";
import { INDUSTRIES } from "../../../../content/catalog";
import styles from "./eventos.module.css";

export const metadata: Metadata = {
  title: "Eventos",
  description:
    "Ferias de empleo, hackathons y concursos para estudiantes en España, con la web oficial de quien los organiza y las fechas solo cuando las publica.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function EventsPage({ searchParams }: { searchParams: SearchParams }) {
  const data = loadEvents();
  const filters = parseEventFilters(await searchParams, data.events);
  const rows = filterEvents(data.events, filters);
  const today = todayInSpain();
  const cities = citiesOf(data.events);
  const activeCount = Object.values(filters).filter(Boolean).length;
  const activeIndustry = filters.industria
    ? INDUSTRIES.find((i) => i.slug === filters.industria)
    : undefined;
  const icsSlug = filters.industria ?? "todas";
  const icsLabel = activeIndustry
    ? `Descargar calendario (.ics) de ${activeIndustry.title}`
    : "Descargar calendario (.ics) de todos los próximos";

  // Each chip links to the same filters with one key toggled, so the page works without scripts.
  const toggle = <K extends keyof EventFilters>(key: K, value: EventFilters[K]): string =>
    filterHref({ ...filters, [key]: filters[key] === value ? null : value });
  const without = (key: keyof EventFilters): string => filterHref({ ...filters, [key]: null });

  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="events" />}
        eyebrow="Oportunidades"
        title="Eventos para estudiantes"
        lead="Ferias de empleo, hackathons y concursos, siempre con el enlace a la web de quien los organiza. Solo mostramos una fecha si esa web la publica; si no, lo decimos."
      />
      <FilterBar label="Filtros" landmark="navigation" activeCount={activeCount}>
        <FilterGroup label="Industria">
          <Chip href={without("industria")} pressed={filters.industria === null} scroll={false}>
            Todas
          </Chip>
          {INDUSTRIES.map((i) => (
            <Chip
              key={i.slug}
              href={toggle("industria", i.slug)}
              pressed={filters.industria === i.slug}
              scroll={false}
            >
              {i.title}
            </Chip>
          ))}
        </FilterGroup>
        <FilterGroup label="Ciudad">
          <Chip href={without("ciudad")} pressed={filters.ciudad === null} scroll={false}>
            Todas
          </Chip>
          {cities.map((c) => (
            <Chip key={c} href={toggle("ciudad", c)} pressed={filters.ciudad === c} scroll={false}>
              {c}
            </Chip>
          ))}
        </FilterGroup>
        <FilterGroup label="Formato">
          <Chip href={without("formato")} pressed={filters.formato === null} scroll={false}>
            Todos
          </Chip>
          {FORMATS.map((f) => (
            <Chip
              key={f}
              href={toggle("formato", f)}
              pressed={filters.formato === f}
              scroll={false}
            >
              {FORMAT_LABELS[f]}
            </Chip>
          ))}
        </FilterGroup>
      </FilterBar>
      <p className={styles.export}>
        <a href={`/eventos/ics/industria/${icsSlug}`} download={`path-eventos-${icsSlug}.ics`}>
          {icsLabel}
        </a>
      </p>
      <EventList events={rows} statusOf={(e) => statusOf(e, today)} clearHref="/eventos" />
      <Colophon>
        <SourceList
          title="Fuentes: la página oficial de cada evento"
          sources={data.events.map((e) => ({
            title: `${e.name}: ${e.source_url}`,
            url: e.source_url,
            accessed: e.reviewed_at,
          }))}
        />
        <ReviewedBy
          reviewer={data.reviewer}
          reviewedAt={data.reviewed_at}
          nextReview={data.next_review}
        />
      </Colophon>
    </Page>
  );
}
