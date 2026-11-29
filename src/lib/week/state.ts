/**
 * "Done" ticks of the week list, kept in this browser (`path.week.v1`). The list itself is derived
 * from other data on every visit; only the ticks are stored, and they reset when a new week starts.
 * Storage can be missing or throw (private mode): every access is wrapped.
 */
export const WEEK_KEY = "path.week.v1";
const VERSION = 1;

export interface WeekState {
  /** Monday (`YYYY-MM-DD`) of the week these ticks belong to. */
  week: string;
  done: string[];
}

/** Ticks of the given week; anything stored for another week (or malformed) is ignored. */
export function parseWeekState(value: unknown, week: string): WeekState {
  const empty: WeekState = { week, done: [] };
  if (typeof value !== "object" || value === null) return empty;
  const v = value as Record<string, unknown>;
  if (v.week !== week || !Array.isArray(v.done)) return empty;
  const done = v.done.filter((x): x is string => typeof x === "string" && x.length <= 300);
  return { week, done: [...new Set(done)].slice(0, 50) };
}

export function toggleDone(state: WeekState, id: string): WeekState {
  const has = state.done.includes(id);
  return { week: state.week, done: has ? state.done.filter((x) => x !== id) : [...state.done, id] };
}

export function serializeWeekState(state: WeekState): string {
  return JSON.stringify({ version: VERSION, week: state.week, done: state.done });
}

export function loadWeekState(week: string): WeekState {
  try {
    const raw = window.localStorage.getItem(WEEK_KEY);
    return parseWeekState(raw ? JSON.parse(raw) : null, week);
  } catch {
    return { week, done: [] };
  }
}

/** False when the browser refused to store (the ticks last until the page closes). */
export function saveWeekState(state: WeekState): boolean {
  try {
    window.localStorage.setItem(WEEK_KEY, serializeWeekState(state));
    return true;
  } catch {
    return false;
  }
}
