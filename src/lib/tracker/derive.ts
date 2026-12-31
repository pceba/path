import { STAGE_SLUGS, type Application, type Stage } from "./types";

export function groupByStage(items: Application[]): Record<Stage, Application[]> {
  const out = Object.fromEntries(STAGE_SLUGS.map((s) => [s, [] as Application[]])) as Record<
    Stage,
    Application[]
  >;
  for (const item of items) out[item.stage].push(item);
  return out;
}

/** YYYY-MM-DD in the user's local time zone (not UTC, so "today" matches their calendar). */
export function localDate(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Overdue open steps (excluding `descartada` and `oferta`) plus upcoming steps dated through
 * `today + days`, sorted ascending by `next_step_on` so overdue dates appear first.
 */
export function upcomingSteps(items: Application[], today: string, days = 14): Application[] {
  const end = new Date(`${today}T00:00:00`);
  end.setDate(end.getDate() + days);
  const limit = localDate(end);
  return items
    .filter((a) => {
      if (a.next_step_on === null || a.stage === "descartada") return false;
      if (a.next_step_on < today) return a.stage !== "oferta";
      return a.next_step_on <= limit;
    })
    .sort((a, b) =>
      a.next_step_on! < b.next_step_on! ? -1 : a.next_step_on! > b.next_step_on! ? 1 : 0,
    );
}
