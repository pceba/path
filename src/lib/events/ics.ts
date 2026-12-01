import type { CareerEvent } from "./types";

// Same escaping and all-day conventions as src/lib/calendar/ics.ts (read-only there, so repeated
// here: the calendar builder is tied to the programme shape and its «Abre/Cierra» pair).
const esc = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const compact = (iso: string) => iso.replace(/-/g, "");

function nextDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * One all-day VEVENT spanning the dates the official page states (DTEND is exclusive, so the day
 * after the last one). Returns `null` when the event has no dates: nothing is guessed.
 */
export function buildEventIcs(e: CareerEvent, stamp = new Date()): string | null {
  if (!e.starts) return null;
  const last = e.ends ?? e.starts;
  const dtstamp = stamp
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  const where = [e.city, e.format === "online" ? "En línea" : null].filter(Boolean).join(", ");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Path//Eventos//ES",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${e.id}-${compact(e.starts)}@path`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART;VALUE=DATE:${compact(e.starts)}`,
    `DTEND;VALUE=DATE:${compact(nextDay(last))}`,
    `SUMMARY:${esc(`${e.name} (${e.edition})`)}`,
    ...(where ? [`LOCATION:${esc(where)}`] : []),
    `DESCRIPTION:${esc(`Organiza: ${e.organiser}. Fuente oficial: ${e.source_url}`)}`,
    `URL:${e.source_url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.join("\r\n") + "\r\n";
}
