import { describe, expect, it } from "vitest";
import { INDUSTRIES, SECTION_SLUGS } from "../../../content/catalog";
import {
  aggregateStudyState,
  ALL_STUDY_KEYS,
  exportAllStudyData,
  exportStudyNotesMarkdown,
  importAllStudyData,
  parseStudyBackup,
  resetAllStudyData,
  STUDY_STORAGE_KEY_LIST,
} from "./aggregate";
import type { StorageLike } from "./planner";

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

describe("aggregateStudyState: empty state", () => {
  it("returns clean zeroes, 70 total chapters, 7 simulators, and null resume target", () => {
    const snap = aggregateStudyState({}, { todayIso: "2026-12-28", nowMs: 1_798_500_000_000 });

    expect(snap.totalChaptersRead).toBe(0);
    expect(snap.totalChapters).toBe(70);
    expect(snap.simulatorsDone).toBe(0);
    expect(snap.totalSimulators).toBe(7);
    expect(snap.streakDays).toBe(0);
    expect(snap.activeLast7).toBe(0);
    expect(snap.reviewQueueCount).toBe(0);
    expect(snap.hasAnyProgress).toBe(false);
    expect(snap.savedChapters).toEqual([]);
    expect(snap.plan).toBeNull();
    expect(snap.resumeTarget).toBeNull();
    expect(snap.byIndustry).toHaveLength(INDUSTRIES.length);

    for (const item of snap.byIndustry) {
      expect(item.readCount).toBe(0);
      expect(item.totalCount).toBe(10);
      expect(item.simulatorDone).toBe(false);
      expect(item.readinessPct).toBe(0);
      expect(item.nextChapterHref).toBe(`/industrias/${item.slug}/como-funciona`);
      expect(item.exerciseHref).toBe(`/industrias/${item.slug}/ejercicio`);
    }
  });
});

describe("aggregateStudyState: rich state across all 11 keys", () => {
  const nowMs = Date.parse("2026-12-28T12:00:00.000Z");

  const richStore: Record<string, string> = {
    [ALL_STUDY_KEYS.guideRead]: JSON.stringify({
      consultoria: ["como-funciona", "subsectores", "el-trabajo", "invalid-slug"],
      "banca-de-inversion": [...SECTION_SLUGS],
      unknown_industry: ["como-funciona"],
    }),
    [ALL_STUDY_KEYS.exerciseDone]: JSON.stringify([
      "consultoria",
      "banca-de-inversion",
      "consultoria",
      "nope",
    ]),
    [ALL_STUDY_KEYS.flashcards]: JSON.stringify({
      "c-1": { box: 3, dueAt: nowMs - 10_000, reviews: 4 }, // mastered
      "c-2": { box: 1, dueAt: nowMs - 5_000, reviews: 2 }, // due
      "c-3": { box: 2, dueAt: nowMs + 86_400_000, reviews: 1 }, // not due
      "c-4": { mastered: true, reviews: 3 }, // mastered via boolean flag
    }),
    [ALL_STUDY_KEYS.mathDrill]: JSON.stringify({
      bestStreak: 9,
      bestSprintScore: 14,
      totalAttempted: 40,
      totalCorrect: 35,
    }),
    [ALL_STUDY_KEYS.exhibitDrill]: JSON.stringify({
      masteredIds: ["cafeterias-urbanas", "saas-retencion", "cafeterias-urbanas"],
      roundsCompleted: 3,
    }),
    [ALL_STUDY_KEYS.studyNotes]: JSON.stringify({
      "consultoria/proceso": {
        bookmarked: true,
        note: "Repasar formato de entrevistas McKinsey.",
        title: "Consultoría: Proceso de selección",
        href: "/industrias/consultoria/proceso",
        updatedAt: "2026-12-27T10:00:00.000Z",
      },
      "private-equity/ejercicio": {
        bookmarked: false,
        note: "Palancas del LBO: EBITDA, deuda y múltiplo.",
        title: "Private equity: Ejercicio",
        href: "/industrias/private-equity/ejercicio",
        updatedAt: "2026-12-28T09:00:00.000Z",
      },
      "empty/ignored": {
        bookmarked: false,
        note: "   ",
        title: "Ignored",
        href: "/industrias/consultoria/como-funciona",
        updatedAt: "2026-12-28T11:00:00.000Z",
      },
    }),
    [ALL_STUDY_KEYS.quickCheck]: JSON.stringify({
      "q-1": "mastered",
      "q-2": "review",
      "q-3": "review",
      "q-4": "invalid",
    }),
    [ALL_STUDY_KEYS.studyPlan]: JSON.stringify({
      industry: "consultoria",
      horizon: "1-semana",
      interviewDate: "2027-01-04",
      completedTaskIds: ["consultoria:proceso"],
    }),
    [ALL_STUDY_KEYS.studyActivity]: JSON.stringify([
      "2026-12-26",
      "2026-12-27",
      "2026-12-28",
      "2026-12-10",
    ]),
    [ALL_STUDY_KEYS.questionPractice]: JSON.stringify({
      "qb-1": { avgScore: 4.5, scores: { estructura: 5 }, practicedAt: "2026-12-27", attempts: 2 },
      "qb-2": { avgScore: 2.2, scores: { estructura: 2 }, practicedAt: "2026-12-28", attempts: 1 },
    }),
    [ALL_STUDY_KEYS.practiceHistory]: JSON.stringify([
      { id: "s1", mode: "case", date: "2026-12-27T10:00:00Z", scores: { estructura: 4 }, turns: 5 },
      { id: "s2", mode: "fit", date: "2026-12-28T10:00:00Z", scores: { claridad: 5 }, turns: 4 },
    ]),
  };

  it("aggregates counts, readiness, saved notes, gym stats, and review queue accurately", () => {
    const snap = aggregateStudyState(richStore, { todayIso: "2026-12-28", nowMs });

    expect(snap.totalChaptersRead).toBe(13); // 3 consultoria + 10 banca
    expect(snap.simulatorsDone).toBe(2);
    expect(snap.streakDays).toBe(3);
    expect(snap.activeLast7).toBe(3);
    // 2 quick-check review + 1 due flashcard + 1 low-score practiced question = 4
    expect(snap.reviewQueueCount).toBe(4);
    expect(snap.hasAnyProgress).toBe(true);

    const consultoria = snap.byIndustry.find((i) => i.slug === "consultoria")!;
    expect(consultoria.readCount).toBe(3);
    expect(consultoria.simulatorDone).toBe(true);
    // 3/10 * 70 = 21 + 30 = 51
    expect(consultoria.readinessPct).toBe(51);
    expect(consultoria.nextChapterHref).toBe("/industrias/consultoria/perfiles");

    const ib = snap.byIndustry.find((i) => i.slug === "banca-de-inversion")!;
    expect(ib.readCount).toBe(10);
    expect(ib.simulatorDone).toBe(true);
    expect(ib.readinessPct).toBe(100);
    expect(ib.nextChapterHref).toBeNull();
    expect(ib.nextChapterTitle).toBeNull();

    // Saved chapters sorted newest first, ignoring empty non-bookmarked entry.
    expect(snap.savedChapters.map((s) => s.key)).toEqual([
      "private-equity/ejercicio",
      "consultoria/proceso",
    ]);

    expect(snap.gym).toEqual({
      mathBestStreak: 9,
      mathBestSprint: 14,
      mathTotalAttempted: 40,
      mathTotalCorrect: 35,
      exhibitMastered: 2,
      exhibitRounds: 3,
      flashcardsMastered: 2,
      flashcardsReviewed: 4,
      questionsPracticed: 2,
      aiPracticeSessions: 2,
    });

    // Resume target picks next unchecked task of active study plan ("consultoria:simulador").
    expect(snap.resumeTarget?.eyebrow).toBe("Siguiente paso de tu plan");
    expect(snap.resumeTarget?.href).toBe("/industrias/consultoria/ejercicio");
  });
});

describe("aggregateStudyState: corrupted JSON in every key", () => {
  it("never throws when all 11 keys contain malformed JSON or hostile payloads", () => {
    const corrupted: Record<string, string> = {};
    for (const key of STUDY_STORAGE_KEY_LIST) {
      corrupted[key] = "{definitely-not-json";
    }
    const snap = aggregateStudyState(corrupted, { todayIso: "2026-12-28", nowMs: 1_000_000 });
    expect(snap.hasAnyProgress).toBe(false);
    expect(snap.totalChaptersRead).toBe(0);
    expect(snap.resumeTarget).toBeNull();
  });

  it("sanitizes unsafe hrefs and prototype-pollution keys", () => {
    const hostile: Record<string, string> = {
      [ALL_STUDY_KEYS.guideRead]:
        '{"__proto__":["como-funciona"],"constructor":["como-funciona"],"consultoria":[123,null,"como-funciona"]}',
      [ALL_STUDY_KEYS.studyNotes]: JSON.stringify({
        evil: {
          bookmarked: true,
          note: "Check link",
          title: "Evil link",
          href: "javascript:alert(1)",
          updatedAt: "not-a-date",
        },
      }),
      [ALL_STUDY_KEYS.mathDrill]: JSON.stringify({
        bestStreak: -5,
        bestSprintScore: "NaN",
        totalAttempted: 5,
        totalCorrect: 99, // clamped to totalAttempted
      }),
    };

    const snap = aggregateStudyState(hostile, { todayIso: "2026-12-28", nowMs: 1_000_000 });
    expect(snap.totalChaptersRead).toBe(1);
    expect(snap.savedChapters[0]?.href).toBe("/industrias");
    expect(snap.gym.mathBestStreak).toBe(0);
    expect(snap.gym.mathTotalCorrect).toBe(5);
  });
});

describe("resumeTarget priority ladder", () => {
  it("prioritizes started guide with highest readCount when no active plan has pending tasks", () => {
    const snap = aggregateStudyState(
      {
        [ALL_STUDY_KEYS.guideRead]: JSON.stringify({
          consultoria: ["como-funciona"],
          "data-science": ["como-funciona", "subsectores", "el-trabajo"],
        }),
      },
      { todayIso: "2026-12-28", nowMs: 1_000_000 },
    );

    expect(snap.resumeTarget?.eyebrow).toBe("Retoma tu guía");
    expect(snap.resumeTarget?.href).toBe("/industrias/data-science/perfiles");
  });

  it("suggests industry simulator when 10/10 chapters are read and simulator is not done", () => {
    const snap = aggregateStudyState(
      {
        [ALL_STUDY_KEYS.guideRead]: JSON.stringify({
          "big-law": [...SECTION_SLUGS],
        }),
      },
      { todayIso: "2026-12-28", nowMs: 1_000_000 },
    );

    expect(snap.resumeTarget?.eyebrow).toBe("Completa el ejercicio");
    expect(snap.resumeTarget?.href).toBe("/industrias/big-law/ejercicio");
  });

  it("suggests review queue when only reviews are pending", () => {
    const snap = aggregateStudyState(
      {
        [ALL_STUDY_KEYS.quickCheck]: JSON.stringify({ item1: "review" }),
      },
      { todayIso: "2026-12-28", nowMs: 1_000_000 },
    );

    expect(snap.resumeTarget?.eyebrow).toBe("Repasos pendientes");
    expect(snap.resumeTarget?.href).toBe("/preparacion/ejercicios");
  });

  it("suggests saved chapter when only bookmarks exist", () => {
    const snap = aggregateStudyState(
      {
        [ALL_STUDY_KEYS.studyNotes]: JSON.stringify({
          "ia/sueldos": {
            bookmarked: true,
            note: "",
            title: "IA: Sueldos",
            href: "/industrias/inteligencia-artificial/sueldos",
            updatedAt: "2026-12-28T08:00:00.000Z",
          },
        }),
      },
      { todayIso: "2026-12-28", nowMs: 1_000_000 },
    );

    expect(snap.resumeTarget?.eyebrow).toBe("Capítulo guardado");
    expect(snap.resumeTarget?.href).toBe("/industrias/inteligencia-artificial/sueldos");
  });
});

describe("exportAllStudyData, exportStudyNotesMarkdown, and resetAllStudyData", () => {
  it("exports clean JSON backup across all 11 keys", () => {
    const source = {
      [ALL_STUDY_KEYS.guideRead]: JSON.stringify({ consultoria: ["como-funciona"] }),
      [ALL_STUDY_KEYS.mathDrill]: "{corrupted",
    };
    const backup = exportAllStudyData(source, "2026-12-28T12:00:00.000Z");

    expect(backup.version).toBe(1);
    expect(backup.exportedAt).toBe("2026-12-28T12:00:00.000Z");
    expect(Object.keys(backup.keys)).toHaveLength(11);
    expect(backup.keys[ALL_STUDY_KEYS.guideRead]).toEqual({ consultoria: ["como-funciona"] });
    expect(backup.keys[ALL_STUDY_KEYS.mathDrill]).toBeNull();
    expect(backup.keys[ALL_STUDY_KEYS.exerciseDone]).toBeNull();
  });

  it("exports Spanish Markdown for both empty and populated notes", () => {
    const emptyMd = exportStudyNotesMarkdown({}, "2026-12-28T12:00:00.000Z");
    expect(emptyMd).toContain("# Mis apuntes de estudio en Path");
    expect(emptyMd).toContain("Todavía no tienes capítulos guardados");

    const populatedMd = exportStudyNotesMarkdown(
      {
        [ALL_STUDY_KEYS.studyNotes]: JSON.stringify({
          "consultoria/caso": {
            bookmarked: true,
            note: "Estructurar primero ingresos y costes.",
            title: "Consultoría: Ejercicio",
            href: "/industrias/consultoria/ejercicio",
            updatedAt: "2026-12-28T10:00:00.000Z",
          },
        }),
      },
      "2026-12-28T12:00:00.000Z",
    );
    expect(populatedMd).toContain("## Consultoría: Ejercicio");
    expect(populatedMd).toContain("- Ruta: /industrias/consultoria/ejercicio");
    expect(populatedMd).toContain("Estructurar primero ingresos y costes.");
  });

  it("resets all 11 localStorage study keys without touching unrelated keys", () => {
    const initial: Record<string, string> = { "other:key": "keep-me" };
    for (const key of STUDY_STORAGE_KEY_LIST) {
      initial[key] = "{}";
    }
    const storage = createMemoryStorage(initial);
    resetAllStudyData(storage);

    for (const key of STUDY_STORAGE_KEY_LIST) {
      expect(storage.map.has(key)).toBe(false);
    }
    expect(storage.map.get("other:key")).toBe("keep-me");
  });
});

describe("parseStudyBackup and importAllStudyData", () => {
  const fullValidStore: Record<string, string> = {
    [ALL_STUDY_KEYS.guideRead]: JSON.stringify({
      consultoria: ["como-funciona", "proceso"],
      "private-equity": ["como-funciona"],
    }),
    [ALL_STUDY_KEYS.exerciseDone]: JSON.stringify(["consultoria"]),
    [ALL_STUDY_KEYS.flashcards]: JSON.stringify({
      "fc-1": { box: 3, dueAt: 1_798_500_000_000, reviews: 4 },
    }),
    [ALL_STUDY_KEYS.mathDrill]: JSON.stringify({
      bestStreak: 7,
      bestSprintScore: 12,
      totalAttempted: 25,
      totalCorrect: 22,
    }),
    [ALL_STUDY_KEYS.exhibitDrill]: JSON.stringify({
      masteredIds: ["saas-retencion"],
      roundsCompleted: 2,
    }),
    [ALL_STUDY_KEYS.studyNotes]: JSON.stringify({
      "consultoria/proceso": {
        bookmarked: true,
        note: "Repasar casos de mercado.",
        title: "Consultoría: Proceso",
        href: "/industrias/consultoria/proceso",
        updatedAt: "2026-12-28T10:00:00.000Z",
      },
    }),
    [ALL_STUDY_KEYS.quickCheck]: JSON.stringify({ "qc-1": "mastered", "qc-2": "review" }),
    [ALL_STUDY_KEYS.studyPlan]: JSON.stringify({
      industry: "consultoria",
      horizon: "1-semana",
      interviewDate: "2027-01-12",
      completedTaskIds: ["consultoria:cv"],
    }),
    [ALL_STUDY_KEYS.studyActivity]: JSON.stringify(["2026-12-27", "2026-12-28"]),
    [ALL_STUDY_KEYS.questionPractice]: JSON.stringify({
      "qb-1": { avgScore: 4, scores: { estructura: 4 }, attempts: 1 },
    }),
    [ALL_STUDY_KEYS.practiceHistory]: JSON.stringify([
      { id: "ai-1", mode: "case", date: "2026-12-28T10:00:00Z", scores: { claridad: 5 } },
    ]),
  };

  it("validates exported backup and computes accurate preview summary", () => {
    const exported = exportAllStudyData(fullValidStore, "2026-12-28T14:30:00.000Z");
    const result = parseStudyBackup(JSON.stringify(exported));

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.summary).toEqual({
      exportedAt: "2026-12-28T14:30:00.000Z",
      chaptersRead: 3,
      simulatorsDone: 1,
      notesCount: 1,
      planIndustry: "consultoria",
      populatedKeyCount: 11,
    });
  });

  it("recovers all 11 study keys in a full export -> reset -> import round trip", () => {
    const storage = createMemoryStorage(fullValidStore);
    const beforeSnapshot = aggregateStudyState(storage, {
      todayIso: "2026-12-28",
      nowMs: 1_798_500_000_000,
    });
    const rawBackup = JSON.stringify(exportAllStudyData(storage, "2026-12-28T14:30:00.000Z"));

    resetAllStudyData(storage);
    expect(storage.map.size).toBe(0);

    const imported = importAllStudyData(rawBackup, storage);
    expect(imported.ok).toBe(true);
    for (const key of STUDY_STORAGE_KEY_LIST) {
      expect(storage.map.has(key)).toBe(true);
    }

    const afterSnapshot = aggregateStudyState(storage, {
      todayIso: "2026-12-28",
      nowMs: 1_798_500_000_000,
    });
    expect(afterSnapshot).toEqual(beforeSnapshot);
  });

  it("removes keys set to null in the backup while restoring populated keys", () => {
    const storage = createMemoryStorage(fullValidStore);
    const partialSource = {
      [ALL_STUDY_KEYS.guideRead]: JSON.stringify({ "big-law": ["como-funciona"] }),
    };
    const backup = exportAllStudyData(partialSource, "2026-12-28T15:00:00.000Z");

    const imported = importAllStudyData(backup, storage);
    expect(imported.ok).toBe(true);
    expect(storage.map.get(ALL_STUDY_KEYS.guideRead)).toBe(
      JSON.stringify({ "big-law": ["como-funciona"] }),
    );
    expect(storage.map.has(ALL_STUDY_KEYS.studyNotes)).toBe(false);
    expect(storage.map.has(ALL_STUDY_KEYS.studyPlan)).toBe(false);
  });

  it("rejects non-JSON, wrong version, partial keys, unknown keys, prototype pollution, and malformed payloads without touching storage", () => {
    const storage = createMemoryStorage({
      [ALL_STUDY_KEYS.guideRead]: JSON.stringify({ consultoria: ["como-funciona"] }),
    });
    const baseline = new Map(storage.map);
    const validBackup = exportAllStudyData(fullValidStore, "2026-12-28T14:30:00.000Z");

    const invalidInputs: string[] = [
      "",
      "{not-json",
      "[]",
      JSON.stringify({ ...validBackup, version: 2 }),
      JSON.stringify({ ...validBackup, exportedAt: "not-a-date" }),
      JSON.stringify({ ...validBackup, extraField: true }),
      JSON.stringify({
        version: 1,
        exportedAt: "2026-12-28T14:30:00.000Z",
        keys: { [ALL_STUDY_KEYS.guideRead]: { consultoria: ["como-funciona"] } },
      }),
      JSON.stringify({
        version: 1,
        exportedAt: "2026-12-28T14:30:00.000Z",
        keys: { ...validBackup.keys, "unknown:key": true },
      }),
      `{"version":1,"exportedAt":"2026-12-28T14:30:00.000Z","__proto__":{"polluted":true},"keys":${JSON.stringify(validBackup.keys)}}`,
      `{"version":1,"exportedAt":"2026-12-28T14:30:00.000Z","keys":{"__proto__":null,${JSON.stringify(validBackup.keys).slice(1)}}`,
      `{"version":1,"exportedAt":"2026-12-28T14:30:00.000Z","keys":{${JSON.stringify(ALL_STUDY_KEYS.studyNotes)}: {"constructor": {"bookmarked": true}}, ${Object.entries(
        validBackup.keys,
      )
        .filter(([k]) => k !== ALL_STUDY_KEYS.studyNotes)
        .map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`)
        .join(",")}}}`,
      JSON.stringify({
        ...validBackup,
        keys: { ...validBackup.keys, [ALL_STUDY_KEYS.guideRead]: ["not-an-object"] },
      }),
      JSON.stringify({
        ...validBackup,
        keys: { ...validBackup.keys, [ALL_STUDY_KEYS.exerciseDone]: ["unknown-industry"] },
      }),
      JSON.stringify({
        ...validBackup,
        keys: {
          ...validBackup.keys,
          [ALL_STUDY_KEYS.studyPlan]: { industry: "consultoria", horizon: "invalid-horizon" },
        },
      }),
      JSON.stringify({
        ...validBackup,
        keys: { ...validBackup.keys, [ALL_STUDY_KEYS.studyActivity]: ["2026-02-30"] },
      }),
      JSON.stringify({
        ...validBackup,
        keys: { ...validBackup.keys, [ALL_STUDY_KEYS.quickCheck]: { q1: "unknown" } },
      }),
      JSON.stringify({
        ...validBackup,
        keys: { ...validBackup.keys, [ALL_STUDY_KEYS.mathDrill]: { bestStreak: -3 } },
      }),
      JSON.stringify({
        ...validBackup,
        keys: { ...validBackup.keys, [ALL_STUDY_KEYS.practiceHistory]: [{ mode: "case" }] },
      }),
    ];

    for (const raw of invalidInputs) {
      const result = importAllStudyData(raw, storage);
      expect(result.ok).toBe(false);
      expect(storage.map).toEqual(baseline);
    }
  });

  it("rolls back all keys atomically if storage.setItem throws a quota error mid-restore", () => {
    const initial = {
      [ALL_STUDY_KEYS.guideRead]: JSON.stringify({ consultoria: ["como-funciona"] }),
      [ALL_STUDY_KEYS.exerciseDone]: JSON.stringify(["consultoria"]),
    };
    const backing = createMemoryStorage(initial);
    let writeCount = 0;
    const flakyStorage: StorageLike = {
      getItem: (key) => backing.getItem(key),
      removeItem: (key) => backing.removeItem(key),
      setItem: (key, value) => {
        writeCount += 1;
        if (writeCount === 3) {
          throw new Error("QuotaExceededError");
        }
        backing.setItem(key, value);
      },
    };

    const backup = exportAllStudyData(fullValidStore, "2026-12-28T14:30:00.000Z");
    const result = importAllStudyData(backup, flakyStorage);

    expect(result.ok).toBe(false);
    expect(backing.map.get(ALL_STUDY_KEYS.guideRead)).toBe(initial[ALL_STUDY_KEYS.guideRead]);
    expect(backing.map.get(ALL_STUDY_KEYS.exerciseDone)).toBe(initial[ALL_STUDY_KEYS.exerciseDone]);
    expect(backing.map.has(ALL_STUDY_KEYS.mathDrill)).toBe(false);
  });

  it("aggregates per-category math accuracy and pace, identifies weakest category, and round-trips in version 1 backups", () => {
    const storeWithCategories: Record<string, string> = {
      ...fullValidStore,
      [ALL_STUDY_KEYS.mathDrill]: JSON.stringify({
        bestStreak: 7,
        bestSprintScore: 12,
        totalAttempted: 10,
        totalCorrect: 7,
        byCategory: {
          margenes: { attempted: 4, correct: 4, totalMs: 16000 },
          crecimiento: { attempted: 2, correct: 1, totalMs: 12000 },
          breakeven: { attempted: 4, correct: 2, totalMs: 30000 },
        },
      }),
    };

    const snap = aggregateStudyState(storeWithCategories, {
      todayIso: "2026-12-28",
      nowMs: 1_798_500_000_000,
    });

    expect(snap.gym.mathByCategory).toEqual([
      {
        category: "margenes",
        label: "Márgenes",
        attempted: 4,
        correct: 4,
        accuracyPct: 100,
        avgPaceSec: 4,
      },
      {
        category: "crecimiento",
        label: "Crecimiento",
        attempted: 2,
        correct: 1,
        accuracyPct: 50,
        avgPaceSec: 6,
      },
      {
        category: "breakeven",
        label: "Punto de equilibrio",
        attempted: 4,
        correct: 2,
        accuracyPct: 50,
        avgPaceSec: 7.5,
      },
    ]);
    // Tie at 50 % accuracy breaks by slower average pace (7.5 s > 6 s).
    expect(snap.gym.mathWeakestCategory?.category).toBe("breakeven");

    // Export -> reset -> import round trip preserves byCategory cleanly.
    const storage = createMemoryStorage(storeWithCategories);
    const exported = exportAllStudyData(storage, "2026-12-28T16:00:00.000Z");
    const parsed = parseStudyBackup(JSON.stringify(exported));
    expect(parsed.ok).toBe(true);

    resetAllStudyData(storage);
    const imported = importAllStudyData(JSON.stringify(exported), storage);
    expect(imported.ok).toBe(true);

    const restoredSnap = aggregateStudyState(storage, {
      todayIso: "2026-12-28",
      nowMs: 1_798_500_000_000,
    });
    expect(restoredSnap.gym.mathByCategory).toEqual(snap.gym.mathByCategory);
    expect(restoredSnap.gym.mathWeakestCategory).toEqual(snap.gym.mathWeakestCategory);

    // Rejects malformed byCategory payloads in version 1 backups.
    const invalidByCategoryPayloads = [
      { ...(exported.keys[ALL_STUDY_KEYS.mathDrill] as Record<string, unknown>), byCategory: [] },
      {
        ...(exported.keys[ALL_STUDY_KEYS.mathDrill] as Record<string, unknown>),
        byCategory: { unknownCat: { attempted: 1, correct: 1, totalMs: 1000 } },
      },
      {
        ...(exported.keys[ALL_STUDY_KEYS.mathDrill] as Record<string, unknown>),
        byCategory: { margenes: { attempted: -2, correct: 0, totalMs: 1000 } },
      },
    ];
    for (const badMath of invalidByCategoryPayloads) {
      const badBackup = {
        ...exported,
        keys: { ...exported.keys, [ALL_STUDY_KEYS.mathDrill]: badMath },
      };
      expect(parseStudyBackup(JSON.stringify(badBackup)).ok).toBe(false);
    }
  });
});
