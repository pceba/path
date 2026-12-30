import { buildVCalendar, compactDate, escapeUri, type AllDayEvent } from "@/lib/ics/vcalendar";
import type { Programme } from "./types";
import { PROGRAMME_LABELS } from "./types";

const PRODID = "-//Path//Calendario//ES";

function programmeEvents(p: Programme): AllDayEvent[] {
  const items: { uid: string; date: string; title: string }[] = [];
  const name = `${p.firm} (${PROGRAMME_LABELS[p.programme]})`;
  if (p.opens) items.push({ uid: "open", date: p.opens, title: `Abre: ${name}` });
  if (p.closes) items.push({ uid: "close", date: p.closes, title: `Cierra: ${name}` });
  if (items.length === 0) return [];
  const slug = p.firm.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const safeUrl = escapeUri(p.source_url);
  return items.map((e) => ({
    uid: `${slug}-${p.programme}-${e.uid}-${compactDate(e.date)}@path`,
    startDate: e.date,
    summary: e.title,
    description: `Fuente oficial: ${safeUrl}`,
    url: p.source_url,
  }));
}

/**
 * All-day events for the dates the official page states: one for the opening, one for the closing.
 * Returns `null` when the row has no dates (nothing to add).
 */
export function buildIcs(p: Programme, stamp = new Date()): string | null {
  const events = programmeEvents(p);
  if (events.length === 0) return null;
  return buildVCalendar(events, { prodId: PRODID, stamp });
}

/**
 * Combined RFC-5545 calendar for a filtered set of programmes (for example, one industry).
 * Returns `null` when none of the programmes publish dates yet.
 */
export function buildProgrammesIcs(
  programmes: readonly Programme[],
  options: { label?: string; stamp?: Date } = {},
): string | null {
  const events = programmes.flatMap((p) => programmeEvents(p));
  if (events.length === 0) return null;
  const calendarName = options.label
    ? `Path: plazos de ${options.label}`
    : "Path: plazos publicados";
  return buildVCalendar(events, {
    prodId: PRODID,
    calendarName,
    stamp: options.stamp,
  });
}
