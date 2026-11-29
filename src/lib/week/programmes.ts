import type { Programme } from "@/lib/calendar/types";

/** Rows that publish at least one date. A row with both dates null can never become an action. */
export function datedProgrammes(rows: readonly Programme[]): Programme[] {
  return rows.filter((p) => p.opens !== null || p.closes !== null);
}
