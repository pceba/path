import { describe, expect, it } from "vitest";
import { INDUSTRIES, SECTION_SLUGS, type IndustrySlug } from "../../../content/catalog";
import {
  activeDaysLast7,
  computeStudyStreak,
  daysUntilInterview,
  deriveAutoCompletedTaskIds,
  generateStudyPlan,
  HORIZONS,
  isValidIsoDate,
  loadStudyPlan,
  parseStudyActivity,
  parseStudyPlan,
  recordStudyActivity,
  saveStudyPlan,
  STUDY_ACTIVITY_KEY,
  STUDY_PLAN_KEY,
  subscribeStudyStorage,
  togglePlanTask,
  type StorageLike,
  type StudyHorizon,
} from "./planner";

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike & {
  map: Map<string, string>;
} {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

const VALID_SECTIONS = new Set<string>(SECTION_SLUGS);
const VALID_KINDS = new Set(["guia", "simulador", "gimnasio", "preguntas", "cv", "aplicacion"]);

function isAllowedHref(href: string, industry: IndustrySlug): boolean {
  const staticRoutes = new Set([
    "/preparacion/ejercicios",
    `/preparacion/preguntas?industria=${industry}`,
    "/preparacion/cv",
    "/encaje",
    "/calendario",
    "/ofertas",
    `/preparacion/practica-ia?industria=${industry}`,
  ]);
  if (staticRoutes.has(href)) return true;

  const prefix = `/industrias/${industry}/`;
  if (href.startsWith(prefix)) {
    const section = href.slice(prefix.length);
    return VALID_SECTIONS.has(section);
  }
  return false;
}

describe("generateStudyPlan", () => {
  it("generates deterministic, non-empty phased plans with valid routes for all 4 horizons x 7 industries", () => {
    for (const industry of INDUSTRIES) {
      for (const horizon of HORIZONS) {
        const planA = generateStudyPlan(industry.slug, horizon.id);
        const planB = generateStudyPlan(industry.slug, horizon.id);
        expect(planA).toEqual(planB);
        expect(planA.length).toBeGreaterThanOrEqual(3);

        const seenTaskIds = new Set<string>();
        for (const phase of planA) {
          expect(phase.title.length).toBeGreaterThan(0);
          expect(phase.tasks.length).toBeGreaterThan(0);
          for (const task of phase.tasks) {
            expect(seenTaskIds.has(task.id)).toBe(false);
            seenTaskIds.add(task.id);
            expect(VALID_KINDS.has(task.kind)).toBe(true);
            expect(isAllowedHref(task.href, industry.slug)).toBe(true);
          }
        }
      }
    }
  });

  it("scales task count sensibly across horizons (1-semana < 2-semanas < 1-mes)", () => {
    const countTasks = (h: StudyHorizon) =>
      generateStudyPlan("consultoria", h).reduce((sum, p) => sum + p.tasks.length, 0);

    expect(countTasks("1-semana")).toBeLessThan(countTasks("2-semanas"));
    expect(countTasks("2-semanas")).toBeLessThan(countTasks("1-mes"));
    expect(countTasks("explorar")).toBeGreaterThanOrEqual(6);
  });

  it("tailors simulator task copy to each industry", () => {
    const consultingSim = generateStudyPlan("consultoria", "1-semana")
      .flatMap((p) => p.tasks)
      .find((t) => t.kind === "simulador");
    const peSim = generateStudyPlan("private-equity", "1-semana")
      .flatMap((p) => p.tasks)
      .find((t) => t.kind === "simulador");
    const lawSim = generateStudyPlan("big-law", "1-semana")
      .flatMap((p) => p.tasks)
      .find((t) => t.kind === "simulador");

    expect(consultingSim?.title).not.toBe(peSim?.title);
    expect(peSim?.title).toContain("LBO");
    expect(lawSim?.title.toLowerCase()).toContain("cláusula");
  });
});

describe("daysUntilInterview and ISO date validation", () => {
  it("validates strict calendar ISO dates including leap years", () => {
    expect(isValidIsoDate("2028-02-29")).toBe(true);
    expect(isValidIsoDate("2026-02-29")).toBe(false);
    expect(isValidIsoDate("2026-02-30")).toBe(false);
    expect(isValidIsoDate("2026-13-01")).toBe(false);
    expect(isValidIsoDate("26-01-01")).toBe(false);
    expect(isValidIsoDate(null)).toBe(false);
  });

  it("computes positive, zero, and negative countdowns cleanly", () => {
    expect(daysUntilInterview("2026-12-31", "2026-12-28")).toBe(3);
    expect(daysUntilInterview("2026-12-28", "2026-12-28")).toBe(0);
    expect(daysUntilInterview("2026-12-25", "2026-12-28")).toBe(-3);
    expect(daysUntilInterview("2027-01-02", "2026-12-28")).toBe(5);
  });

  it("returns null for missing or invalid dates", () => {
    expect(daysUntilInterview(null, "2026-12-28")).toBeNull();
    expect(daysUntilInterview("", "2026-12-28")).toBeNull();
    expect(daysUntilInterview("2026-02-30", "2026-12-28")).toBeNull();
    expect(daysUntilInterview("2026-12-31", "bad-today")).toBeNull();
  });
});

describe("study plan persistence and corruption guards", () => {
  it("parses valid plan JSON and deduplicates task IDs", () => {
    const raw = JSON.stringify({
      industry: "banca-de-inversion",
      horizon: "1-semana",
      interviewDate: "2027-01-15",
      completedTaskIds: ["a", "b", "a", "", 42],
    });
    expect(parseStudyPlan(raw)).toEqual({
      industry: "banca-de-inversion",
      horizon: "1-semana",
      interviewDate: "2027-01-15",
      completedTaskIds: ["a", "b"],
    });
  });

  it("drops invalid interviewDate while keeping valid plan fields", () => {
    const raw = JSON.stringify({
      industry: "data-science",
      horizon: "explorar",
      interviewDate: "2026-02-31",
      completedTaskIds: [],
    });
    expect(parseStudyPlan(raw)).toEqual({
      industry: "data-science",
      horizon: "explorar",
      interviewDate: null,
      completedTaskIds: [],
    });
  });

  it("returns null for corrupted JSON or invalid industry/horizon", () => {
    expect(parseStudyPlan(null)).toBeNull();
    expect(parseStudyPlan("{not-json")).toBeNull();
    expect(parseStudyPlan("[]")).toBeNull();
    expect(parseStudyPlan(JSON.stringify({ industry: "unknown", horizon: "1-semana" }))).toBeNull();
    expect(
      parseStudyPlan(JSON.stringify({ industry: "consultoria", horizon: "3-dias" })),
    ).toBeNull();
  });

  it("saves, loads, and toggles tasks while recording activity", () => {
    const storage = createMemoryStorage();
    expect(loadStudyPlan(storage)).toBeNull();

    saveStudyPlan(
      {
        industry: "consultoria",
        horizon: "2-semanas",
        interviewDate: "2027-01-10",
        completedTaskIds: [],
      },
      storage,
    );
    expect(storage.map.has(STUDY_PLAN_KEY)).toBe(true);

    const afterCheck = togglePlanTask("consultoria:proceso", undefined, storage);
    expect(afterCheck.completedTaskIds).toEqual(["consultoria:proceso"]);
    expect(parseStudyActivity(storage.map.get(STUDY_ACTIVITY_KEY)).length).toBe(1);

    const afterUncheck = togglePlanTask("consultoria:proceso", undefined, storage);
    expect(afterUncheck.completedTaskIds).toEqual([]);
  });
});

describe("activity log and streak math", () => {
  it("parses, deduplicates, filters invalid dates, and sorts chronologically", () => {
    const raw = JSON.stringify(["2026-12-28", "bad", "2026-12-26", "2026-12-28", "2026-02-30"]);
    expect(parseStudyActivity(raw)).toEqual(["2026-12-26", "2026-12-28"]);
    expect(parseStudyActivity("{broken")).toEqual([]);
    expect(parseStudyActivity(null)).toEqual([]);
  });

  it("computes consecutive streak ending today or yesterday, ignoring future dates", () => {
    const today = "2026-12-28";
    expect(computeStudyStreak(["2026-12-26", "2026-12-27", "2026-12-28"], today)).toBe(3);
    // Streak stays alive through today if studied yesterday.
    expect(computeStudyStreak(["2026-12-25", "2026-12-26", "2026-12-27"], today)).toBe(3);
    // Gap breaks streak.
    expect(computeStudyStreak(["2026-12-24", "2026-12-25", "2026-12-28"], today)).toBe(1);
    // Two days ago with nothing since is 0.
    expect(computeStudyStreak(["2026-12-26"], today)).toBe(0);
    // Future dates are ignored.
    expect(computeStudyStreak(["2026-12-28", "2026-12-29", "2026-12-30"], today)).toBe(1);
  });

  it("counts active days in the inclusive last 7 days window", () => {
    const today = "2026-12-28";
    const dates = [
      "2026-12-21", // 7 days ago -> outside 7-day inclusive window [Dec 22 .. Dec 28]
      "2026-12-22", // inside
      "2026-12-25", // inside
      "2026-12-25", // duplicate
      "2026-12-28", // inside
      "2026-12-29", // future -> outside
    ];
    expect(activeDaysLast7(dates, today)).toBe(3);
  });

  it("records unique activity days into storage without duplicating", () => {
    const storage = createMemoryStorage();
    expect(recordStudyActivity("2026-12-27", storage)).toEqual(["2026-12-27"]);
    expect(recordStudyActivity("2026-12-28", storage)).toEqual(["2026-12-27", "2026-12-28"]);
    expect(recordStudyActivity("2026-12-28", storage)).toEqual(["2026-12-27", "2026-12-28"]);
  });

  it("subscribes safely on SSR (node environment) returning a no-op cleanup", () => {
    const unsubscribe = subscribeStudyStorage(() => {});
    expect(typeof unsubscribe).toBe("function");
    unsubscribe();
  });
});

describe("deriveAutoCompletedTaskIds", () => {
  it("auto-completes matching chapters, simulator, gym, question bank, and AI practice for the active industry", () => {
    const autoIds = deriveAutoCompletedTaskIds("consultoria", "2-semanas", {
      readChaptersByIndustry: {
        consultoria: ["como-funciona", "proceso"],
        "big-law": ["subsectores", "empresas"],
      },
      completedSimulators: ["consultoria"],
      hasGymPractice: true,
      questionsPracticed: 3,
      aiPracticeSessions: 1,
    });

    expect(autoIds).toEqual([
      "consultoria:como-funciona",
      "consultoria:proceso",
      "consultoria:simulador",
      "consultoria:gimnasio",
      "consultoria:preguntas",
      "consultoria:practica-ia",
    ]);
  });

  it("never auto-completes manual-only tasks or tasks belonging to other industries", () => {
    const autoIds = deriveAutoCompletedTaskIds("private-equity", "1-mes", {
      readChaptersByIndustry: {
        consultoria: ["como-funciona", "subsectores", "el-trabajo", "perfiles", "proceso"],
      },
      completedSimulators: ["consultoria"],
      hasGymPractice: false,
      questionsPracticed: 0,
      aiPracticeSessions: 0,
    });

    expect(autoIds).toEqual([]);
  });
});
