import type { CareerEvent } from "./types";

// Same escaping and all-day conventions as src/lib/calendar/ics.ts (read-only there, so repeated
// here: the calendar builder is tied to the programme shape and its «Abre/Cierra» pair).
const esc = (s: string) =>
  s
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n")
    .replace(/\r/g, "");
const escUri = (s: string) => s.replace(/[\r\n]/g, "");
const compact = (iso: string) => iso.replace(/-/g, "");

function nextDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function formatStamp(stamp: Date): string {
  return stamp
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

function buildVeventLines(e: CareerEvent, dtstamp: string): string[] | null {
  if (!e.starts) return null;
  const last = e.ends ?? e.starts;
  const where = [e.city, e.format === "online" ? "En línea" : null].filter(Boolean).join(", ");
  return [
    "BEGIN:VEVENT",
    `UID:${e.id}-${compact(e.starts)}@path`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART;VALUE=DATE:${compact(e.starts)}`,
    `DTEND;VALUE=DATE:${compact(nextDay(last))}`,
    `SUMMARY:${esc(`${e.name} (${e.edition})`)}`,
    ...(where ? [`LOCATION:${esc(where)}`] : []),
    `DESCRIPTION:${esc(`Organiza: ${e.organiser}. Fuente oficial: ${escUri(e.source_url)}`)}`,
    `URL:${escUri(e.source_url)}`,
    "END:VEVENT",
  ];
}

/**
 * One all-day VEVENT spanning the dates the official page states (DTEND is exclusive, so the day
 * after the last one). Returns `null` when the event has no dates: nothing is guessed.
 */
export function buildEventIcs(e: CareerEvent, stamp = new Date()): string | null {
  const vevent = buildVeventLines(e, formatStamp(stamp));
  if (!vevent) return null;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Path//Eventos//ES",
    "CALSCALE:GREGORIAN",
    ...vevent,
    "END:VCALENDAR",
  ];
  return lines.join("\r\n") + "\r\n";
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
  const dtstamp = formatStamp(stamp);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Path//Eventos//ES",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${esc(calendarName)}`,
  ];
  for (const event of events) {
    const vevent = buildVeventLines(event, dtstamp);
    if (vevent) lines.push(...vevent);
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}
