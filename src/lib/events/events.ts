import { parseProgrammes } from "../calendar/parse";
import { INDUSTRIES, type IndustrySlug } from "../../../content/catalog";
import {
  EVENT_KINDS,
  FORMAT_LABELS,
  FORMATS,
  type CareerEvent,
  type EventFile,
  type EventFilters,
  type EventFormat,
  type EventKind,
  type EventStatus,
  type RawEvent,
  type RawEventFile,
} from "./types";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const INDUSTRY_SLUGS = new Set<string>(INDUSTRIES.map((i) => i.slug));

function isRealDate(iso: string): boolean {
  if (!ISO.test(iso)) return false;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}

function need(cond: boolean, id: string, msg: string): asserts cond {
  if (!cond) throw new Error(`eventos.yaml, "${id}": ${msg}`);
}

/**
 * Validates the parsed YAML. It throws on anything the page could misrepresent: an unknown
 * industry, a date that is not ISO, an end before the start, an end without a start, a missing
 * official URL or review date.
 */
export function parseEvents(text: string): EventFile {
  const raw = parseProgrammes(text) as unknown as RawEventFile;
  need(Array.isArray(raw.events), "(file)", "missing `events` list");
  const ids = new Set<string>();
  const events = raw.events.map((r: RawEvent): CareerEvent => {
    const id = r.id ?? "(no id)";
    need(Boolean(r.id) && /^[a-z0-9-]+$/.test(r.id), id, "`id` must be a lowercase slug");
    need(!ids.has(id), id, "duplicate id");
    ids.add(id);
    need(
      Boolean(r.name && r.organiser && r.edition && r.note),
      id,
      "name, organiser, edition, note",
    );
    need((EVENT_KINDS as readonly string[]).includes(r.kind), id, `unknown kind "${r.kind}"`);
    need(
      r.format === null || (FORMATS as readonly string[]).includes(r.format),
      id,
      `unknown format "${r.format}"`,
    );
    const industries = (r.industries ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const s of industries) need(INDUSTRY_SLUGS.has(s), id, `unknown industry "${s}"`);
    need(/^https:\/\//.test(r.source_url ?? ""), id, "`source_url` must be an https URL");
    for (const k of ["reviewed_at", "next_review"] as const) {
      need(isRealDate(r[k] ?? ""), id, `\`${k}\` must be an ISO date`);
    }
    need(r.next_review > r.reviewed_at, id, "`next_review` must be after `reviewed_at`");
    need(r.starts === null || isRealDate(r.starts), id, "`starts` must be null or an ISO date");
    need(r.ends === null || isRealDate(r.ends), id, "`ends` must be null or an ISO date");
    need(r.ends === null || r.starts !== null, id, "`ends` needs `starts`");
    need(r.ends === null || r.ends >= r.starts!, id, "`ends` is before `starts`");
    return {
      id: r.id,
      name: r.name,
      organiser: r.organiser,
      kind: r.kind as EventKind,
      industries: industries as IndustrySlug[],
      city: r.city,
      format: r.format as EventFormat | null,
      starts: r.starts,
      ends: r.ends ?? r.starts,
      edition: r.edition,
      note: r.note,
      source_url: r.source_url,
      reviewed_at: r.reviewed_at,
      next_review: r.next_review,
    };
  });
  return {
    reviewer: raw.reviewer,
    reviewed_at: raw.reviewed_at,
    next_review: raw.next_review,
    events,
  };
}

/** Status from today's ISO date. An event without dates is never guessed. */
export function statusOf(e: Pick<CareerEvent, "starts" | "ends">, today: string): EventStatus {
  if (!e.starts) return "nodates";
  return (e.ends ?? e.starts) < today ? "past" : "upcoming";
}

/** Today's date in Spain as `YYYY-MM-DD`, so «ya celebrado» flips at local midnight. */
export function todayInSpain(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

/** «26 al 28 de febrero de 2027», «14 de octubre de 2026», «30 de mayo al 2 de junio de 2027». */
export function formatRange(starts: string, ends: string | null): string {
  const [y1, m1, d1] = starts.split("-").map(Number) as [number, number, number];
  if (!ends || ends === starts) return `${d1} de ${MONTHS[m1 - 1]} de ${y1}`;
  const [y2, m2, d2] = ends.split("-").map(Number) as [number, number, number];
  if (y1 === y2 && m1 === m2) return `${d1} al ${d2} de ${MONTHS[m1 - 1]} de ${y1}`;
  if (y1 === y2) return `${d1} de ${MONTHS[m1 - 1]} al ${d2} de ${MONTHS[m2 - 1]} de ${y1}`;
  return `${d1} de ${MONTHS[m1 - 1]} de ${y1} al ${d2} de ${MONTHS[m2 - 1]} de ${y2}`;
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Reads `?industria=`, `?ciudad=` and `?formato=`; anything that is not in the data is dropped. */
export function parseEventFilters(
  params: Record<string, string | string[] | undefined>,
  events: CareerEvent[],
): EventFilters {
  const industria = first(params.industria);
  const ciudad = first(params.ciudad);
  const formato = first(params.formato);
  return {
    industria: industria && INDUSTRY_SLUGS.has(industria) ? (industria as IndustrySlug) : null,
    ciudad: ciudad && events.some((e) => e.city === ciudad) ? ciudad : null,
    formato:
      formato && (FORMATS as readonly string[]).includes(formato) ? (formato as EventFormat) : null,
  };
}

/** An event with no industries is open to all, so it matches every industry filter. */
export function filterEvents(events: CareerEvent[], f: EventFilters): CareerEvent[] {
  return events.filter(
    (e) =>
      (f.industria === null || e.industries.length === 0 || e.industries.includes(f.industria)) &&
      (f.ciudad === null || e.city === f.ciudad) &&
      (f.formato === null || e.format === f.formato),
  );
}

/** Distinct cities in the data, alphabetical (Spanish collation). */
export function citiesOf(events: CareerEvent[]): string[] {
  return [...new Set(events.flatMap((e) => (e.city ? [e.city] : [])))].sort((a, b) =>
    a.localeCompare(b, "es"),
  );
}

/** Query string for a filter state; empty when nothing is set. */
export function filterHref(f: EventFilters): string {
  const q = new URLSearchParams();
  if (f.industria) q.set("industria", f.industria);
  if (f.ciudad) q.set("ciudad", f.ciudad);
  if (f.formato) q.set("formato", f.formato);
  const s = q.toString();
  return s ? `/eventos?${s}` : "/eventos";
}

function slugPart(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** `.ics` feed URL carrying active `industria`, `ciudad`, and `formato` filters. */
export function eventsIcsHref(f: EventFilters): string {
  const slug = f.industria ?? "todas";
  const q = new URLSearchParams();
  if (f.ciudad) q.set("ciudad", f.ciudad);
  if (f.formato) q.set("formato", f.formato);
  const qs = q.toString();
  return qs ? `/eventos/ics/industria/${slug}?${qs}` : `/eventos/ics/industria/${slug}`;
}

/** ASCII-safe `.ics` filename matching the active filters. */
export function eventsIcsFilename(f: EventFilters): string {
  const parts = [f.industria ?? "todas"];
  if (f.ciudad) {
    const citySlug = slugPart(f.ciudad);
    if (citySlug) parts.push(citySlug);
  }
  if (f.formato) parts.push(f.formato);
  return `path-eventos-${parts.join("-")}.ics`;
}

/** Human-readable Spanish link label for the `.ics` download on `/eventos`. */
export function eventsIcsLabel(f: EventFilters, industryTitle: string | null): string {
  const extras = [f.ciudad, f.formato ? FORMAT_LABELS[f.formato].toLowerCase() : null].filter(
    Boolean,
  );
  if (extras.length === 0) {
    return industryTitle
      ? `Descargar calendario (.ics) de ${industryTitle}`
      : "Descargar calendario (.ics) de todos los próximos";
  }
  const base = industryTitle
    ? `Descargar calendario (.ics) de ${industryTitle}`
    : "Descargar calendario (.ics) de próximos eventos";
  return `${base} (${extras.join(", ")})`;
}

/** `X-WR-CALNAME` calendar title for the filtered `.ics` feed. */
export function eventsIcsCalendarName(f: EventFilters, industryTitle: string | null): string {
  const base = industryTitle ? `Path: Eventos de ${industryTitle}` : "Path: Todos los eventos";
  const extras = [f.ciudad, f.formato ? FORMAT_LABELS[f.formato].toLowerCase() : null].filter(
    Boolean,
  );
  return extras.length > 0 ? `${base} (${extras.join(", ")})` : base;
}
