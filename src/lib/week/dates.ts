/** Date helpers on `YYYY-MM-DD` strings. UTC maths, so DST never shifts a day count. */

const MS_DAY = 86_400_000;

function toUtc(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y!, m! - 1, d!);
}

/** Whole days from `a` to `b` (positive when `b` is later). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUtc(b) - toUtc(a)) / MS_DAY);
}

export function addDays(iso: string, days: number): string {
  return new Date(toUtc(iso) + days * MS_DAY).toISOString().slice(0, 10);
}

/** The Monday of the week that contains `iso` (weeks run Monday to Sunday, as in Spain). */
export function weekStart(iso: string): string {
  const day = new Date(toUtc(iso)).getUTCDay(); // 0 = Sunday
  return addDays(iso, -((day + 6) % 7));
}

export const isIsoDate = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

const MONTHS_SHORT = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

/** "2026-12-03" -> "3 dic". */
export function shortDate(iso: string): string {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS_SHORT[m! - 1]}`;
}

/** "hoy", "mañana", "en 4 días", "hace 3 días". */
export function relativeDays(from: string, to: string): string {
  const n = daysBetween(from, to);
  if (n === 0) return "hoy";
  if (n === 1) return "mañana";
  if (n === -1) return "ayer";
  return n > 0 ? `en ${n} días` : `hace ${-n} días`;
}
