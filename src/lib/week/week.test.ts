import { describe, expect, it } from "vitest";
import type { Programme } from "@/lib/calendar/types";
import { allDone, buildWeek, nextAction } from "./build";
import { addDays, daysBetween, relativeDays, shortDate, weekStart } from "./dates";
import { parseWeekState, serializeWeekState, toggleDone } from "./state";
import { MAX_ACTIONS, type WeekApplication, type WeekInput } from "./types";

const TODAY = "2026-12-02"; // a Wednesday

const app = (over: Partial<WeekApplication> & { id: string }): WeekApplication => ({
  firm: "Acme",
  stage: "enviada",
  next_step: null,
  next_step_on: null,
  ...over,
});

const programme = (over: Partial<Programme>): Programme => ({
  firm: "Firma Uno",
  industry: "consultoria",
  programme: "internship",
  opens: null,
  closes: null,
  status_note: "",
  source_url: "https://example.com/careers",
  checked_at: "2026-11-28",
  ...over,
});

const input = (over: Partial<WeekInput> = {}): WeekInput => ({
  applications: [],
  programmes: [],
  onboardingDone: [],
  profile: null,
  ...over,
});

describe("dates", () => {
  it("counts whole days and shifts across month ends", () => {
    expect(daysBetween("2026-12-02", "2026-12-09")).toBe(7);
    expect(daysBetween("2026-12-09", "2026-12-02")).toBe(-7);
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
  it("finds the Monday of the week (Sunday belongs to the week before)", () => {
    expect(weekStart("2026-12-02")).toBe("2026-11-30");
    expect(weekStart("2026-11-30")).toBe("2026-11-30");
    expect(weekStart("2026-12-06")).toBe("2026-11-30");
    expect(weekStart("2026-12-07")).toBe("2026-12-07");
  });
  it("formats short dates and relative days in Spanish", () => {
    expect(shortDate("2026-12-03")).toBe("3 dic");
    expect(relativeDays(TODAY, TODAY)).toBe("hoy");
    expect(relativeDays(TODAY, "2026-12-03")).toBe("mañana");
    expect(relativeDays(TODAY, "2026-12-06")).toBe("en 4 días");
    expect(relativeDays(TODAY, "2026-11-29")).toBe("hace 3 días");
  });
});

describe("buildWeek", () => {
  it("empty input: only the first onboarding step, pointing at the diagnostic", () => {
    const week = buildWeek(input(), TODAY);
    expect(week).toHaveLength(1);
    expect(week[0]).toMatchObject({ kind: "onboarding", href: "/diagnostico" });
  });

  it("empty input with onboarding finished: nothing to do", () => {
    const done = ["diagnostico", "guia", "encaje", "candidatura"] as const;
    expect(buildWeek(input({ onboardingDone: [...done] }), TODAY)).toEqual([]);
  });

  it("typical week: dated steps first, soonest first, then the rest, at most five", () => {
    const week = buildWeek(
      input({
        applications: [
          app({ id: "a", firm: "Late", next_step: "Caso", next_step_on: "2026-12-06" }),
          app({ id: "b", firm: "Soon", next_step: "Entrevista", next_step_on: "2026-12-03" }),
          app({ id: "c", firm: "Far", next_step: "Test", next_step_on: "2027-01-20" }),
          app({ id: "d", firm: "Wish", stage: "interes" }),
        ],
        onboardingDone: ["diagnostico", "guia", "encaje", "candidatura"],
        profile: { industries: ["consulting"], skills: ["Excel"] },
      }),
      TODAY,
    );
    expect(week.map((a) => a.kind)).toEqual(["due", "due", "undated", "offers"]);
    expect(week[0]!.title).toBe("Soon: Entrevista");
    expect(week[0]!.why).toBe("Toca mañana (3 dic).");
    expect(week[1]!.title).toBe("Late: Caso");
    expect(week.every((a) => a.why.length > 0 && a.href.length > 0)).toBe(true);
    // A step dated beyond seven days is not a task for this week.
    expect(week.some((a) => a.title.startsWith("Far"))).toBe(false);
  });

  it("overdue steps rank above everything, the most overdue first", () => {
    const week = buildWeek(
      input({
        applications: [
          app({ id: "a", firm: "Today", next_step: "Llamar", next_step_on: TODAY }),
          app({ id: "b", firm: "Old", next_step: "Test", next_step_on: "2026-11-20" }),
          app({ id: "c", firm: "Recent", next_step: "Caso", next_step_on: "2026-12-01" }),
        ],
      }),
      TODAY,
    );
    expect(week.map((a) => [a.kind, a.title])).toEqual([
      ["overdue", "Old: Test"],
      ["overdue", "Recent: Caso"],
      ["due", "Today: Llamar"],
      ["onboarding", "Haz el diagnóstico"],
    ]);
    expect(week[0]!.why).toContain("hace 12 días");
  });

  it("skips discarded rows and offers", () => {
    const week = buildWeek(
      input({
        applications: [
          app({ id: "a", stage: "descartada", next_step_on: "2026-11-20", next_step: "x" }),
          app({ id: "b", stage: "oferta", next_step_on: "2026-11-20", next_step: "x" }),
        ],
        onboardingDone: ["diagnostico", "guia", "encaje", "candidatura"],
      }),
      TODAY,
    );
    expect(week).toEqual([]);
  });

  it("caps the list at five and keeps stale rows to two", () => {
    const stale = Array.from({ length: 6 }, (_, i) =>
      app({ id: `s${i}`, firm: `Quiet ${i}`, updated_at: "2026-11-01T10:00:00.000Z" }),
    );
    const due = Array.from({ length: 4 }, (_, i) =>
      app({ id: `d${i}`, firm: `Due ${i}`, next_step: "Paso", next_step_on: "2026-12-04" }),
    );
    const week = buildWeek(input({ applications: [...stale, ...due] }), TODAY);
    expect(week).toHaveLength(MAX_ACTIONS);
    expect(week.filter((a) => a.kind === "stale")).toHaveLength(1);
    const onlyStale = buildWeek(input({ applications: stale }), TODAY);
    expect(onlyStale.filter((a) => a.kind === "stale")).toHaveLength(2);
  });

  it("flags a waiting application with no change in two weeks, not a fresh one", () => {
    const week = buildWeek(
      input({
        applications: [
          app({ id: "a", firm: "Quiet", updated_at: "2026-11-10T09:00:00.000Z" }),
          app({ id: "b", firm: "Fresh", updated_at: "2026-11-25T09:00:00.000Z" }),
        ],
        onboardingDone: ["diagnostico", "guia", "encaje", "candidatura"],
      }),
      TODAY,
    );
    expect(week).toHaveLength(1);
    expect(week[0]).toMatchObject({ kind: "stale", title: "Quiet: ¿hay novedades?" });
    expect(week[0]!.why).toContain("22 días");
  });

  it("calendar: published windows appear, null dates never do", () => {
    const week = buildWeek(
      input({
        programmes: [
          programme({ firm: "Null Co" }),
          programme({ firm: "Closing Co", opens: "2026-11-01", closes: "2026-12-10" }),
          programme({ firm: "Opening Co", programme: "graduate", opens: "2026-12-08" }),
          programme({ firm: "Far Co", opens: "2027-03-01", closes: "2027-04-01" }),
          programme({ firm: "Past Co", opens: "2026-10-01", closes: "2026-11-15" }),
        ],
        onboardingDone: ["diagnostico", "guia", "encaje", "candidatura"],
      }),
      TODAY,
    );
    expect(week.map((a) => a.title)).toEqual([
      "Closing Co: cierra la solicitud de prácticas",
      "Opening Co: abre la solicitud de graduate",
    ]);
    expect(week[0]).toMatchObject({ external: true, href: "https://example.com/careers" });
    expect(week[0]!.dueOn).toBe("2026-12-10");
  });

  it("calendar: a closing date already in the tracker is not listed twice", () => {
    const week = buildWeek(
      input({
        programmes: [programme({ firm: "Closing Co", closes: "2026-12-10" })],
        applications: [
          app({
            id: "a",
            firm: "Closing Co",
            stage: "interes",
            next_step: "Presentar la solicitud",
            next_step_on: "2026-12-10",
          }),
        ],
        onboardingDone: ["diagnostico", "guia", "encaje", "candidatura"],
      }),
      TODAY,
    );
    expect(week).toEqual([]);
  });

  it("profile: the first industry sends the guide step to its guide", () => {
    const week = buildWeek(
      input({
        onboardingDone: ["diagnostico", "encaje", "candidatura"],
        profile: { industries: ["big-law", "consulting"], skills: [] },
      }),
      TODAY,
    );
    const guide = week.find((a) => a.kind === "onboarding")!;
    expect(guide.href).toBe("/industrias/big-law");
    expect(guide.title).toContain("Lee la guía de");
  });

  it("profile without industries asks for them; with them it adds the weekly offers check", () => {
    const empty = buildWeek(
      input({
        onboardingDone: ["diagnostico", "guia", "encaje", "candidatura"],
        profile: { industries: [], skills: [] },
      }),
      TODAY,
    );
    expect(empty.map((a) => a.kind)).toEqual(["profile"]);
    const filled = buildWeek(
      input({
        onboardingDone: ["diagnostico", "guia", "encaje", "candidatura"],
        profile: { industries: ["ai"], skills: [] },
      }),
      TODAY,
    );
    expect(filled.map((a) => a.kind)).toEqual(["offers"]);
  });

  it("is deterministic and does not mutate its input", () => {
    const apps = [
      app({ id: "b", firm: "B", next_step: "x", next_step_on: "2026-12-04" }),
      app({ id: "a", firm: "A", next_step: "y", next_step_on: "2026-12-04" }),
    ];
    const snapshot = JSON.stringify(apps);
    const first = buildWeek(input({ applications: apps }), TODAY);
    const second = buildWeek(input({ applications: [...apps].reverse() }), TODAY);
    expect(first).toEqual(second);
    expect(JSON.stringify(apps)).toBe(snapshot);
  });
});

describe("done ticks", () => {
  const week = buildWeek(
    input({
      applications: [
        app({ id: "a", firm: "A", next_step: "x", next_step_on: "2026-12-03" }),
        app({ id: "b", firm: "B", next_step: "y", next_step_on: "2026-12-04" }),
      ],
      onboardingDone: ["diagnostico", "guia", "encaje", "candidatura"],
    }),
    TODAY,
  );

  it("next best action is the first one not done; all done ends the list", () => {
    expect(nextAction(week, new Set())!.title).toBe("A: x");
    expect(nextAction(week, new Set([week[0]!.id]))!.title).toBe("B: y");
    const everything = new Set(week.map((a) => a.id));
    expect(nextAction(week, everything)).toBeNull();
    expect(allDone(week, everything)).toBe(true);
    expect(allDone(week, new Set([week[0]!.id]))).toBe(false);
    expect(allDone([], new Set())).toBe(false);
  });

  it("stored ticks only count for the same week", () => {
    const stored = JSON.parse(serializeWeekState({ week: "2026-11-30", done: ["x", "y"] }));
    expect(parseWeekState(stored, "2026-11-30").done).toEqual(["x", "y"]);
    expect(parseWeekState(stored, "2026-12-07").done).toEqual([]);
  });

  it("tolerates garbage and toggles both ways", () => {
    for (const bad of [null, 3, "x", [], { week: "2026-11-30" }, { week: "2026-11-30", done: 4 }]) {
      expect(parseWeekState(bad, "2026-11-30")).toEqual({ week: "2026-11-30", done: [] });
    }
    expect(
      parseWeekState({ week: "2026-11-30", done: ["a", 5, "a", null] }, "2026-11-30").done,
    ).toEqual(["a"]);
    const on = toggleDone({ week: "2026-11-30", done: [] }, "a");
    expect(on.done).toEqual(["a"]);
    expect(toggleDone(on, "a").done).toEqual([]);
  });
});
