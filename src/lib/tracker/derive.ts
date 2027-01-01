import { STAGE_SLUGS, type Application, type ChecklistItem, type Stage } from "./types";

/**
 * Picks the active open checklist step: earliest dated open item (ties broken by list order),
 * or the first open item if none have a due date. Returns null when empty or all items are done.
 */
export function activeChecklistItem(checklist: readonly ChecklistItem[]): ChecklistItem | null {
  const open = checklist.filter((item) => !item.done);
  if (open.length === 0) return null;
  let earliest: ChecklistItem | null = null;
  for (const item of open) {
    if (item.due_on !== null && (earliest === null || item.due_on < earliest.due_on!)) {
      earliest = item;
    }
  }
  return earliest ?? open[0]!;
}

/** Derives synced `next_step` and `next_step_on` from a checklist (nulls when all items are done). */
export function deriveNextStepFromChecklist(checklist: readonly ChecklistItem[]): {
  next_step: string | null;
  next_step_on: string | null;
} {
  const active = activeChecklistItem(checklist);
  return active
    ? { next_step: active.text, next_step_on: active.due_on }
    : { next_step: null, next_step_on: null };
}

/** Counts completed and total steps in a checklist. */
export function checklistProgress(checklist: readonly ChecklistItem[]): {
  done: number;
  total: number;
} {
  let done = 0;
  for (const item of checklist) {
    if (item.done) done += 1;
  }
  return { done, total: checklist.length };
}

/** Flips one checklist item by ID and recomputes the synced `next_step` and `next_step_on`. */
export function toggleChecklistItem(
  checklist: readonly ChecklistItem[],
  itemId: string,
): {
  checklist: ChecklistItem[];
  toggled: ChecklistItem | null;
  next_step: string | null;
  next_step_on: string | null;
} {
  let toggled: ChecklistItem | null = null;
  const nextChecklist = checklist.map((item) => {
    if (item.id !== itemId) return item;
    toggled = { ...item, done: !item.done };
    return toggled;
  });
  const derived = deriveNextStepFromChecklist(nextChecklist);
  return { checklist: nextChecklist, toggled, ...derived };
}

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
