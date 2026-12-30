import { buildVCalendar, compactDate, escapeUri, type AllDayEvent } from "@/lib/ics/vcalendar";
import type { CareerEvent } from "./types";

const PRODID = "-//Path//Eventos//ES";

function toAllDayEvent(e: CareerEvent): AllDayEvent | null {
  if (!e.starts) return null;
  const where = [e.city, e.format === "online" ? "En línea" : null].filter(Boolean).join(", ");
  return {
    uid: `${e.id}-${compactDate(e.starts)}@path`,
    startDate: e.starts,
    endDateInclusive: e.ends ?? e.starts,
    summary: `${e.name} (${e.edition})`,
    location: where || undefined,
    description: `Organiza: ${e.organiser}. Fuente oficial: ${escapeUri(e.source_url)}`,
    url: e.source_url,
  };
}

/**
 * One all-day VEVENT spanning the dates the official page states (DTEND is exclusive, so the day
 * after the last one). Returns `null` when the event has no dates: nothing is guessed.
 */
export function buildEventIcs(e: CareerEvent, stamp = new Date()): string | null {
  const event = toAllDayEvent(e);
  if (!event) return null;
  return buildVCalendar([event], { prodId: PRODID, stamp });
}

/**
 * Combines all dated events into one RFC 5545 VCALENDAR feed with X-WR-CALNAME.
 * Undated events are omitted: nothing is guessed.
 */
export function buildEventsIcs(
  events: readonly CareerEvent[],
  calendarName: string,
  stamp = new Date(),
): string {
  const items = events.flatMap((event) => {
    const mapped = toAllDayEvent(event);
    return mapped ? [mapped] : [];
  });
  return buildVCalendar(items, { prodId: PRODID, calendarName, stamp });
}
