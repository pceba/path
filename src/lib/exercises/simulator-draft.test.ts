import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearSimulatorDraft,
  isDraftRecord,
  loadSimulatorDraft,
  parseSimulatorDraft,
  readDraftBoolean,
  readDraftBooleanArray,
  readDraftNullableString,
  readDraftNumber,
  readDraftString,
  readDraftStringArray,
  saveSimulatorDraft,
  serializeSimulatorDraft,
  SIMULATOR_DRAFT_VERSION,
  SIMULATOR_NOTES_MAX,
  simulatorDraftKey,
  type SimulatorDraft,
} from "./simulator-draft";

type SamplePayload = {
  answer: string;
  checked: boolean;
  choice: string | null;
  tags: string[];
  ticks: boolean[];
  slider: number;
};

function validateSamplePayload(raw: unknown): SamplePayload | null {
  if (!isDraftRecord(raw)) return null;
  if (raw.reject === true) return null;
  return {
    answer: readDraftString(raw.answer),
    checked: readDraftBoolean(raw.checked),
    choice: readDraftNullableString(raw.choice),
    tags: readDraftStringArray(raw.tags, 5),
    ticks: readDraftBooleanArray(raw.ticks, 3),
    slider: readDraftNumber(raw.slider, 9.0, 7.5, 11.0),
  };
}

const makeSampleDraft = (
  over: Partial<SimulatorDraft<SamplePayload>> = {},
): SimulatorDraft<SamplePayload> => ({
  version: SIMULATOR_DRAFT_VERSION,
  currentStep: 2,
  seconds: 145,
  notes: "Supuesto: EBITDA 18 M€, mediana 9,0x",
  savedAt: "2027-01-01T10:00:00.000Z",
  payload: {
    answer: "162",
    checked: true,
    choice: "8-10",
    tags: ["a", "b"],
    ticks: [true, false, true],
    slider: 9.5,
  },
  ...over,
});

describe("parseSimulatorDraft and serializeSimulatorDraft", () => {
  it("returns null for missing, empty, corrupted JSON, or non-object values", () => {
    expect(parseSimulatorDraft(null, 4)).toBeNull();
    expect(parseSimulatorDraft(undefined, 4)).toBeNull();
    expect(parseSimulatorDraft("", 4)).toBeNull();
    expect(parseSimulatorDraft("{broken json", 4)).toBeNull();
    expect(parseSimulatorDraft("[]", 4)).toBeNull();
    expect(parseSimulatorDraft('"hello"', 4)).toBeNull();
    expect(parseSimulatorDraft("42", 4)).toBeNull();
  });

  it("round-trips a valid simulator draft cleanly", () => {
    const draft = makeSampleDraft();
    const raw = serializeSimulatorDraft(draft);
    const parsed = parseSimulatorDraft(raw, 4, validateSamplePayload);
    expect(parsed).toEqual(draft);
  });

  it("rejects schema version mismatches", () => {
    const oldVersion = JSON.stringify({ ...makeSampleDraft(), version: 0 });
    const futureVersion = JSON.stringify({
      ...makeSampleDraft(),
      version: SIMULATOR_DRAFT_VERSION + 1,
    });
    const missingVersion = JSON.stringify({ ...makeSampleDraft(), version: undefined });

    expect(parseSimulatorDraft(oldVersion, 4, validateSamplePayload)).toBeNull();
    expect(parseSimulatorDraft(futureVersion, 4, validateSamplePayload)).toBeNull();
    expect(parseSimulatorDraft(missingVersion, 4, validateSamplePayload)).toBeNull();
  });

  it("rejects out-of-range or non-integer currentStep values", () => {
    expect(
      parseSimulatorDraft(JSON.stringify({ ...makeSampleDraft(), currentStep: -1 }), 4),
    ).toBeNull();
    expect(
      parseSimulatorDraft(JSON.stringify({ ...makeSampleDraft(), currentStep: 5 }), 4),
    ).toBeNull();
    expect(
      parseSimulatorDraft(JSON.stringify({ ...makeSampleDraft(), currentStep: 1.5 }), 4),
    ).toBeNull();
    expect(
      parseSimulatorDraft(JSON.stringify({ ...makeSampleDraft(), currentStep: "2" }), 4),
    ).toBeNull();
  });

  it("rejects drafts when payload validation fails or payload is not an object", () => {
    const badPayload = JSON.stringify({ ...makeSampleDraft(), payload: "not-an-object" });
    const rejectedPayload = JSON.stringify({
      ...makeSampleDraft(),
      payload: { reject: true },
    });
    expect(parseSimulatorDraft(badPayload, 4, validateSamplePayload)).toBeNull();
    expect(parseSimulatorDraft(rejectedPayload, 4, validateSamplePayload)).toBeNull();
  });

  it("sanitizes seconds, truncates notes at 8,000 chars, and normalizes field helpers", () => {
    const raw = JSON.stringify({
      version: SIMULATOR_DRAFT_VERSION,
      currentStep: 1,
      seconds: -42,
      notes: "n".repeat(SIMULATOR_NOTES_MAX + 250),
      savedAt: "invalid-date",
      payload: {
        answer: 123,
        checked: "yes",
        choice: 99,
        tags: ["ok", 123, "b", "c", "d", "e", "f"],
        ticks: [true, "nope"],
        slider: 999,
      },
    });

    const parsed = parseSimulatorDraft(raw, 4, validateSamplePayload);
    expect(parsed).not.toBeNull();
    expect(parsed?.seconds).toBe(0);
    expect(parsed?.notes).toHaveLength(SIMULATOR_NOTES_MAX);
    expect(parsed?.savedAt).toBe("");
    expect(parsed?.payload).toEqual({
      answer: "",
      checked: false,
      choice: null,
      tags: ["ok", "b", "c", "d", "e"],
      ticks: [true, false, false],
      slider: 11.0,
    });
  });
});

describe("sessionStorage persistence helpers", () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    });
  });

  it("saves, loads, isolates by industrySlug, and clears drafts in sessionStorage", () => {
    const saved = saveSimulatorDraft("banca-de-inversion", {
      currentStep: 2,
      seconds: 95,
      notes: "EV = 18 * 9",
      payload: { answer: "162" },
    });
    expect(saved).toBe(true);
    expect(store.has(simulatorDraftKey("banca-de-inversion"))).toBe(true);
    expect(store.has(simulatorDraftKey("private-equity"))).toBe(false);

    const loaded = loadSimulatorDraft("banca-de-inversion", 4);
    expect(loaded?.currentStep).toBe(2);
    expect(loaded?.seconds).toBe(95);
    expect(loaded?.notes).toBe("EV = 18 * 9");
    expect(loaded?.payload).toEqual({ answer: "162" });

    clearSimulatorDraft("banca-de-inversion");
    expect(loadSimulatorDraft("banca-de-inversion", 4)).toBeNull();
  });

  it("degrades silently when sessionStorage throws", () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    });

    expect(
      saveSimulatorDraft("consultoria", {
        currentStep: 1,
        seconds: 10,
        notes: "",
        payload: {},
      }),
    ).toBe(false);
    expect(loadSimulatorDraft("consultoria", 6)).toBeNull();
    expect(() => clearSimulatorDraft("consultoria")).not.toThrow();
  });
});
