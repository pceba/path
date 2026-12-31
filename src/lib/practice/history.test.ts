import { describe, expect, it } from "vitest";
import {
  addEntry,
  averageScore,
  HISTORY_COMMENT_MAX,
  HISTORY_MAX,
  HISTORY_STEP_MAX,
  HISTORY_STEPS_MAX,
  HISTORY_SUMMARY_MAX,
  makeEntry,
  parseHistory,
  practisedModes,
  removeEntry,
  serializeHistory,
  trendFor,
  type HistoryEntry,
} from "./history";
import { parseFeedback } from "./feedback";
import { getMode } from "./modes";
import { appendDictation, explainSpeechError, getRecognitionCtor, readResults } from "./voice";
import { elapsedSeconds, formatClock, milestoneMessage } from "./timer";

const entry = (over: Partial<HistoryEntry> = {}): HistoryEntry => ({
  id: "a",
  mode: "consultoria",
  date: "2026-11-01T10:00:00.000Z",
  scores: { estructura: 3, calculo: 4 },
  seconds: 600,
  turns: 5,
  ...over,
});

describe("parseHistory", () => {
  it("returns an empty list for missing, broken or non-array values", () => {
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory("")).toEqual([]);
    expect(parseHistory("{nope")).toEqual([]);
    expect(parseHistory('{"id":"a"}')).toEqual([]);
  });

  it("round-trips valid entries, oldest first", () => {
    const list = [entry({ id: "b", date: "2026-11-03T10:00:00.000Z" }), entry()];
    expect(parseHistory(serializeHistory(list)).map((e) => e.id)).toEqual(["a", "b"]);
  });

  it("drops unknown modes, bad dates, empty scores and duplicate ids", () => {
    const raw = JSON.stringify([
      entry(),
      entry({ id: "a" }),
      { ...entry({ id: "m" }), mode: "otro" },
      { ...entry({ id: "d" }), date: "ayer" },
      { ...entry({ id: "s" }), scores: {} },
      { ...entry({ id: "u" }), scores: { inventado: 5 } },
      "texto",
      null,
    ]);
    expect(parseHistory(raw).map((e) => e.id)).toEqual(["a"]);
  });

  it("clamps scores to 1-5, ignores criteria of other modes and sanitises numbers", () => {
    const raw = JSON.stringify([
      {
        ...entry(),
        scores: { estructura: 9, calculo: 0, sintesis: "4", fusiones: 5 },
        seconds: -5,
        turns: "x",
      },
    ]);
    const [e] = parseHistory(raw);
    expect(e?.scores).toEqual({ estructura: 5, sintesis: 4 });
    expect(e?.seconds).toBeNull();
    expect(e?.turns).toBe(0);
  });

  it("keeps only the newest HISTORY_MAX entries", () => {
    const many = Array.from({ length: HISTORY_MAX + 5 }, (_, i) =>
      entry({ id: `e${i}`, date: new Date(Date.UTC(2026, 0, 1 + i)).toISOString() }),
    );
    const parsed = parseHistory(JSON.stringify(many));
    expect(parsed).toHaveLength(HISTORY_MAX);
    expect(parsed[0]?.id).toBe("e5");
  });

  it("preserves backward compatibility with legacy score-only entries and bounds feedback takeaways", () => {
    const legacy = entry({ id: "legacy" });
    const rich = {
      ...entry({ id: "rich", date: "2026-11-02T10:00:00.000Z" }),
      summary: "  " + "A".repeat(HISTORY_SUMMARY_MAX + 40),
      comments: {
        estructura: "B".repeat(HISTORY_COMMENT_MAX + 30),
        inventado: "Debe ignorarse",
        calculo: "   ",
      },
      nextSteps: [
        "C".repeat(HISTORY_STEP_MAX + 25),
        "Segundo paso",
        "Tercer paso",
        "Cuarto paso descartado",
      ],
    };
    const parsed = parseHistory(JSON.stringify([legacy, rich]));
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toEqual(legacy);
    expect(parsed[1]?.summary?.length).toBeLessThanOrEqual(HISTORY_SUMMARY_MAX);
    expect(parsed[1]?.summary?.endsWith("…")).toBe(true);
    expect(Object.keys(parsed[1]?.comments ?? {})).toEqual(["estructura"]);
    expect(parsed[1]?.comments?.estructura?.length).toBeLessThanOrEqual(HISTORY_COMMENT_MAX);
    expect(parsed[1]?.nextSteps).toHaveLength(HISTORY_STEPS_MAX);
    expect(parsed[1]?.nextSteps?.[0]?.length).toBeLessThanOrEqual(HISTORY_STEP_MAX);
  });
});

describe("makeEntry, addEntry, removeEntry", () => {
  const mode = getMode("consultoria");
  const feedback = parseFeedback(
    JSON.stringify({
      resumen: "ok",
      criterios: [
        { id: "estructura", puntuacion: 4, comentario: "" },
        { id: "calculo", puntuacion: 2, comentario: "" },
      ],
    }),
    mode,
  )!;

  it("keeps only rated criteria and rounds the duration", () => {
    const e = makeEntry("consultoria", feedback, {
      id: "x",
      now: new Date("2026-11-29T09:00:00Z"),
      seconds: 61.6,
      turns: 3,
    })!;
    expect(e.scores).toEqual({ estructura: 4, calculo: 2 });
    expect(e.seconds).toBe(62);
    expect(e.date).toBe("2026-11-29T09:00:00.000Z");
    expect(e.summary).toBe("ok");
    expect(e.comments).toBeUndefined();
    expect(e.nextSteps).toBeUndefined();
  });

  it("stores bounded summary, per-criterion comments, and next steps from feedback", () => {
    const richFeedback = parseFeedback(
      JSON.stringify({
        resumen: "Resumen claro y accionable.",
        criterios: [
          { id: "estructura", puntuacion: 4, comentario: "Buen árbol de rentabilidad." },
          { id: "calculo", puntuacion: 3, comentario: "Revisa unidades al final." },
        ],
        siguientes_pasos: ["Paso 1", "Paso 2", "Paso 3", "Paso 4"],
      }),
      mode,
    )!;
    const e = makeEntry("consultoria", richFeedback, {
      id: "rich",
      now: new Date("2026-11-30T09:00:00Z"),
      seconds: 300,
      turns: 4,
    })!;
    expect(e.summary).toBe("Resumen claro y accionable.");
    expect(e.comments).toEqual({
      estructura: "Buen árbol de rentabilidad.",
      calculo: "Revisa unidades al final.",
    });
    expect(e.nextSteps).toEqual(["Paso 1", "Paso 2", "Paso 3"]);
  });

  it("returns null when nothing was rated", () => {
    const empty = { ...feedback, criteria: feedback.criteria.map((c) => ({ ...c, score: 0 })) };
    expect(
      makeEntry("consultoria", empty, { id: "x", now: new Date(), seconds: null, turns: 0 }),
    ).toBeNull();
  });

  it("adds without duplicating an id and removes by id", () => {
    const list = addEntry(addEntry([], entry()), entry({ scores: { estructura: 5 } }));
    expect(list).toHaveLength(1);
    expect(list[0]?.scores).toEqual({ estructura: 5 });
    expect(removeEntry(list, "a")).toEqual([]);
    expect(removeEntry(list, "zzz")).toHaveLength(1);
  });

  it("averages the rated criteria to one decimal", () => {
    expect(averageScore(entry({ scores: { estructura: 3, calculo: 4, sintesis: 4 } }))).toBe(3.7);
  });
});

describe("trendFor and practisedModes", () => {
  const list = [
    entry({ id: "1", date: "2026-11-01T10:00:00Z", scores: { estructura: 2, calculo: 3 } }),
    entry({ id: "2", date: "2026-11-08T10:00:00Z", scores: { estructura: 3, calculo: 3 } }),
    entry({ id: "3", date: "2026-11-15T10:00:00Z", scores: { estructura: 5 } }),
    entry({
      id: "4",
      mode: "tecnicas",
      date: "2026-11-20T10:00:00Z",
      scores: { precision: 4 },
    }),
  ];

  it("gives scores in time order with the change against the previous session", () => {
    const t = trendFor(list, "consultoria");
    expect(t.map((c) => c.id)).toEqual(["estructura", "calculo"]);
    expect(t[0]).toMatchObject({ scores: [2, 3, 5], latest: 5, delta: 2 });
    // "calculo" was not rated in the last session: its latest is the previous one.
    expect(t[1]).toMatchObject({ scores: [3, 3], latest: 3, delta: 0 });
  });

  it("has no delta on a first session and nothing for an unpractised mode", () => {
    expect(trendFor(list, "tecnicas")[0]?.delta).toBeNull();
    expect(trendFor(list, "fusiones")).toEqual([]);
    expect(trendFor([], "consultoria")).toEqual([]);
  });

  it("lists practised modes, most recent first", () => {
    expect(practisedModes(list)).toEqual(["tecnicas", "consultoria"]);
    expect(practisedModes([])).toEqual([]);
  });
});

describe("timer helpers", () => {
  it("formats mm:ss and h:mm:ss", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(125)).toBe("02:05");
    expect(formatClock(3725)).toBe("1:02:05");
    expect(formatClock(-4)).toBe("00:00");
  });

  it("announces only every five minutes, in plain Spanish", () => {
    expect(milestoneMessage(0)).toBe("");
    expect(milestoneMessage(299)).toBe("");
    expect(milestoneMessage(300)).toBe("Llevas 5 minutos.");
    expect(milestoneMessage(900)).toBe("Llevas 15 minutos.");
    expect(milestoneMessage(301)).toBe("");
  });

  it("adds the running segment to what was accumulated before the pause", () => {
    expect(elapsedSeconds(61_500, null, 999_999)).toBe(61);
    expect(elapsedSeconds(10_000, 100_000, 105_400)).toBe(15);
    expect(elapsedSeconds(0, 200_000, 100_000)).toBe(0);
  });
});

describe("voice helpers", () => {
  it("detects the constructors only when present", () => {
    class Fake {}
    expect(getRecognitionCtor(undefined)).toBeNull();
    expect(getRecognitionCtor({})).toBeNull();
    expect(getRecognitionCtor({ webkitSpeechRecognition: Fake })).toBe(Fake);
    expect(getRecognitionCtor({ SpeechRecognition: Fake })).toBe(Fake);
  });

  it("appends dictation with one space and never loses what was typed", () => {
    expect(appendDictation("", "  hola mundo ")).toBe("hola mundo");
    expect(appendDictation("Primero", "aclararía el objetivo")).toBe(
      "Primero aclararía el objetivo",
    );
    expect(appendDictation("Primero ", "aclararía")).toBe("Primero aclararía");
    expect(appendDictation("Primero\n", "aclararía")).toBe("Primero\naclararía");
    expect(appendDictation("texto", "   ")).toBe("texto");
  });

  it("splits final and interim results from a recognition event", () => {
    const e = {
      resultIndex: 1,
      results: {
        length: 3,
        0: { isFinal: true, 0: { transcript: "ya dicho" } },
        1: { isFinal: true, 0: { transcript: " hola" } },
        2: { isFinal: false, 0: { transcript: " qué tal" } },
      },
    };
    expect(readResults(e)).toEqual({ final: " hola", interim: " qué tal" });
  });

  it("explains permission errors and stays quiet for harmless ones", () => {
    expect(explainSpeechError("not-allowed")).toContain("permiso");
    expect(explainSpeechError("no-speech")).toBe("");
    expect(explainSpeechError("raro")).toContain("error");
  });
});
