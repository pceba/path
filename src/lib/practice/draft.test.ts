import { describe, expect, it } from "vitest";
import {
  countUserTurns,
  DRAFT_NOTES_MAX,
  hasDraftProgress,
  hasVisibleMessages,
  parseDraft,
  serializeDraft,
  type SessionDraft,
} from "./draft";
import { START_MESSAGE } from "./mode-meta";

const sampleDraft = (over: Partial<SessionDraft> = {}): SessionDraft => ({
  mode: "consultoria",
  messages: [
    { role: "user", content: START_MESSAGE },
    { role: "assistant", content: "Caso ficticio: una cadena de cafeterías." },
    { role: "user", content: "Dividiría el problema en ingresos y costes." },
  ],
  seconds: 185,
  notes: "Ingresos = tiendas x tickets x precio medio",
  savedAt: "2026-12-30T10:00:00.000Z",
  ...over,
});

describe("parseDraft and serializeDraft", () => {
  it("returns null for missing, broken or non-object values", () => {
    expect(parseDraft(null)).toBeNull();
    expect(parseDraft("")).toBeNull();
    expect(parseDraft("{broken")).toBeNull();
    expect(parseDraft("[]")).toBeNull();
  });

  it("round-trips a valid draft without extra fields", () => {
    const raw = serializeDraft(sampleDraft());
    const parsed = parseDraft(raw);
    expect(parsed).toEqual(sampleDraft());
  });

  it("rejects unknown modes and drafts with no visible messages", () => {
    expect(parseDraft(JSON.stringify({ ...sampleDraft(), mode: "desconocido" }))).toBeNull();
    expect(parseDraft(JSON.stringify({ ...sampleDraft(), messages: [] }))).toBeNull();
    expect(
      parseDraft(
        JSON.stringify({
          ...sampleDraft(),
          messages: [{ role: "user", content: START_MESSAGE }],
        }),
      ),
    ).toBeNull();
  });

  it("sanitises seconds, notes, savedAt, and drops malformed messages or unexpected keys", () => {
    const raw = JSON.stringify({
      ...sampleDraft(),
      apiKey: "secret-should-be-dropped",
      seconds: -12,
      notes: "x".repeat(DRAFT_NOTES_MAX + 50),
      savedAt: "not-a-date",
      messages: [
        { role: "system", content: "ignored" },
        { role: "assistant", content: "   " },
        { role: "assistant", content: "Pregunta válida" },
      ],
    });
    const parsed = parseDraft(raw);
    expect(parsed).not.toBeNull();
    expect(parsed?.seconds).toBe(0);
    expect(parsed?.notes).toHaveLength(DRAFT_NOTES_MAX);
    expect(parsed?.savedAt).toBe("");
    expect(parsed?.messages).toEqual([{ role: "assistant", content: "Pregunta válida" }]);
    expect("apiKey" in (parsed as Record<string, unknown>)).toBe(false);
  });

  it("counts user turns excluding START_MESSAGE and detects draft progress", () => {
    const openingOnly = [
      { role: "user" as const, content: START_MESSAGE },
      { role: "assistant" as const, content: "Hola, empezamos." },
    ];
    expect(countUserTurns(sampleDraft().messages)).toBe(1);
    expect(hasVisibleMessages([{ role: "user", content: START_MESSAGE }])).toBe(false);
    expect(hasVisibleMessages(sampleDraft().messages)).toBe(true);
    expect(hasDraftProgress(openingOnly, "")).toBe(false);
    expect(hasDraftProgress(openingOnly, "   ")).toBe(false);
    expect(hasDraftProgress(openingOnly, "Apunte inicial")).toBe(true);
    expect(hasDraftProgress(sampleDraft().messages, "")).toBe(true);
    expect(
      parseDraft(
        JSON.stringify(
          sampleDraft({
            messages: openingOnly,
            notes: "",
          }),
        ),
      ),
    ).toBeNull();
  });

  it("round-trips valid provider values and omits invalid or missing providers", () => {
    for (const provider of ["gemini", "anthropic", "openai"] as const) {
      const draft = sampleDraft({ provider });
      const parsed = parseDraft(serializeDraft(draft));
      expect(parsed).toEqual(draft);
      expect(parsed?.provider).toBe(provider);
    }

    // Legacy drafts without provider still parse cleanly without adding a provider key.
    const legacyParsed = parseDraft(JSON.stringify(sampleDraft()));
    expect(legacyParsed).toEqual(sampleDraft());
    expect("provider" in (legacyParsed as Record<string, unknown>)).toBe(false);

    // Unknown or non-string provider values are dropped while preserving the draft.
    const invalidString = parseDraft(JSON.stringify({ ...sampleDraft(), provider: "desconocido" }));
    expect(invalidString).toEqual(sampleDraft());
    expect("provider" in (invalidString as Record<string, unknown>)).toBe(false);

    const invalidType = parseDraft(JSON.stringify({ ...sampleDraft(), provider: 123 }));
    expect(invalidType).toEqual(sampleDraft());
    expect("provider" in (invalidType as Record<string, unknown>)).toBe(false);
  });
});
