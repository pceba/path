import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import { EventList } from "@/components/events/EventList";
import {
  Chip,
  FilterBar,
  FilterGroup,
  Page,
  PageHeader,
  ReviewedBy,
  SourceList,
} from "@/components/ui";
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
        size="tool"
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
      <p style={{ marginBlockEnd: "var(--space-2)" }}>
        <a
          href={`/eventos/ics/industria/${icsSlug}`}
          download={`path-eventos-${icsSlug}.ics`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            minHeight: "var(--tap)",
            fontSize: "var(--text-sm)",
          }}
        >
          {icsLabel}
        </a>
      </p>
      <EventList events={rows} statusOf={(e) => statusOf(e, today)} clearHref="/eventos" />
      <ReviewedBy
        reviewer={data.reviewer}
        reviewedAt={data.reviewed_at}
        nextReview={data.next_review}
      />
      <SourceList
        title="Fuentes: la página oficial de cada evento"
        sources={data.events.map((e) => ({
          title: `${e.name}: ${e.source_url}`,
          url: e.source_url,
          accessed: e.reviewed_at,
        }))}
      />
    </Page>
  );
}
