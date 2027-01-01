import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DynamicModuleState } from "@/components/ui/useDynamicModule";

const mockUseDynamicModule = vi.fn();

vi.mock("@/components/ui/useDynamicModule", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/ui/useDynamicModule")>();
  return {
    ...actual,
    useDynamicModule: (...args: unknown[]) => mockUseDynamicModule(...args),
  };
});

import { getModeMeta, START_MESSAGE } from "@/lib/practice/mode-meta";
import type { SessionDraft } from "@/lib/practice/draft";

const mockUseSessionDraft = vi.fn<() => SessionDraft | null>(() => null);

vi.mock("@/lib/practice/use-draft", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/practice/use-draft")>();
  return {
    ...actual,
    useSessionDraft: () => mockUseSessionDraft(),
  };
});

import {
  buildPracticeSystemPrompt,
  downloadPracticeTranscript,
  formatMissingKeyMessage,
  isKeyStepDisabled,
  PracticeApp,
  resolvePracticeError,
  resolveSelectedQuestionOnModeChange,
  shouldApplyUrlSync,
  type SelectedQuestion,
} from "./PracticeApp";

function makeState<T>(overrides: Partial<DynamicModuleState<T>> = {}): DynamicModuleState<T> {
  return {
    status: "loading",
    value: null,
    error: null,
    retry: vi.fn(),
    ...overrides,
  };
}

describe("PracticeApp lazy modules", () => {
  beforeEach(() => {
    mockUseDynamicModule.mockReset();
    mockUseSessionDraft.mockReset();
    mockUseSessionDraft.mockReturnValue(null);
  });

  it("renders a Spanish alert Notice and Reintentar when HistoryPanel fails to load", () => {
    mockUseDynamicModule
      // 1st call: HistoryPanel
      .mockReturnValueOnce(makeState({ status: "error", error: new Error("chunk failed") }))
      // 2nd call: FeedbackCards (deferred)
      .mockReturnValueOnce(makeState({ status: "idle" }))
      // 3rd call: demo-feedback (deferred)
      .mockReturnValueOnce(makeState({ status: "idle" }))
      // 4th call: demoTranscript (deferred for default consultoria)
      .mockReturnValueOnce(makeState({ status: "idle" }))
      // 5th call: Composer (deferred in setup)
      .mockReturnValueOnce(makeState({ status: "idle" }));

    const out = renderToStaticMarkup(<PracticeApp />);
    expect(out).toMatch(/class="[^"]*alert[^"]*"/);
    expect(out).toContain("No se ha podido cargar tu historial de sesiones.");
    expect(out).toContain("Reintentar");
  });

  it("renders HistoryPanel and default demo immediately, deferring FeedbackCards, demo-feedback, non-default demos, and Composer in setup", () => {
    const FakeHistory = () => <section>Tu progreso listo</section>;
    mockUseDynamicModule
      .mockReturnValueOnce(makeState({ status: "ready", value: FakeHistory }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "idle" }));

    const out = renderToStaticMarkup(<PracticeApp />);
    expect(out).toContain("Tu progreso listo");
    expect(out).toContain("panaderías de barrio");
    expect(mockUseDynamicModule).toHaveBeenCalledTimes(5);
    expect(mockUseDynamicModule.mock.calls[1]?.[1]).toEqual({ enabled: false });
    expect(mockUseDynamicModule.mock.calls[2]?.[1]).toEqual({ enabled: false });
    expect(mockUseDynamicModule.mock.calls[3]?.[1]).toEqual({ enabled: false });
    expect(mockUseDynamicModule.mock.calls[4]?.[1]).toEqual({ enabled: false });
  });

  it("enables the per-mode demo loader for non-default initialMode and shows a Spanish loading status", () => {
    mockUseDynamicModule
      .mockReturnValueOnce(makeState({ status: "loading" }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "loading" }))
      .mockReturnValueOnce(makeState({ status: "idle" }));

    const out = renderToStaticMarkup(<PracticeApp initialMode="legal" />);
    expect(mockUseDynamicModule.mock.calls[3]?.[1]).toEqual({ enabled: true });
    expect(mockUseDynamicModule.mock.calls[4]?.[1]).toEqual({ enabled: false });
    expect(out).toContain('role="status"');
    expect(out).toContain("Cargando ejemplo...");
  });

  it("renders a Spanish alert Notice and Reintentar when a non-default demo chunk fails to load", () => {
    mockUseDynamicModule
      .mockReturnValueOnce(makeState({ status: "loading" }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "error", error: new Error("ChunkLoadError") }))
      .mockReturnValueOnce(makeState({ status: "idle" }));

    const out = renderToStaticMarkup(<PracticeApp initialMode="legal" />);
    expect(out).toMatch(/class="[^"]*alert[^"]*"/);
    expect(out).toContain("No se ha podido cargar el ejemplo de este modo.");
    expect(out).toContain("Reintentar");
  });

  it("returns false without throwing when transcript dynamic import rejects", async () => {
    const ok = await downloadPracticeTranscript(
      "consultoria",
      getModeMeta("consultoria"),
      [{ role: "user", content: "Hola" }],
      null,
      () => Promise.reject(new Error("ChunkLoadError")),
    );
    expect(ok).toBe(false);
  });

  it("keeps mode-meta.ts free of prompt or full mode runtime imports", () => {
    const metaPath = path.resolve(process.cwd(), "src/lib/practice/mode-meta.ts");
    const source = fs.readFileSync(metaPath, "utf8");
    expect(source).not.toMatch(/^\s*import\b/m);
    expect(source).not.toMatch(/\bimport\s*\(/);
    expect(source).not.toMatch(/prompts\//);
    expect(source).not.toMatch(/runtime\//);
  });
});

describe("PracticeApp selected question", () => {
  const sampleQuestion: SelectedQuestion = {
    id: "tecnica-dcf",
    topic: "Flujos descontados (DCF) y WACC",
    text: "¿En qué consiste un DCF, cómo llegas al flujo de caja libre y qué representa el WACC?",
    mode: "tecnicas",
  };

  beforeEach(() => {
    mockUseDynamicModule.mockReset();
    mockUseSessionDraft.mockReset();
    mockUseSessionDraft.mockReturnValue(null);
    mockUseDynamicModule
      .mockReturnValueOnce(makeState({ status: "loading" }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "loading" }))
      .mockReturnValueOnce(makeState({ status: "idle" }));
  });

  it("renders the selected question banner in setup with topic, text, and free-mode button", () => {
    const out = renderToStaticMarkup(
      <PracticeApp initialMode={sampleQuestion.mode} initialQuestion={sampleQuestion} />,
    );
    expect(out).toContain('data-testid="selected-question-banner"');
    expect(out).toContain("Pregunta elegida");
    expect(out).toContain("La IA abrirá la sesión con esta pregunta del banco.");
    expect(out).toContain(sampleQuestion.topic);
    expect(out).toContain(sampleQuestion.text);
    expect(out).toContain("Practicar en modo libre");
  });

  it("falls back to generic setup without a selected question banner when initialQuestion is omitted", () => {
    const out = renderToStaticMarkup(<PracticeApp initialMode="tecnicas" />);
    expect(out).not.toContain('data-testid="selected-question-banner"');
    expect(out).not.toContain("Practicar en modo libre");
  });

  it("clears the selected question when switching to a different mode, and keeps it on same mode", () => {
    expect(
      resolveSelectedQuestionOnModeChange("tecnicas", "consultoria", sampleQuestion),
    ).toBeNull();
    expect(resolveSelectedQuestionOnModeChange("tecnicas", "tecnicas", sampleQuestion)).toBe(
      sampleQuestion,
    );
  });

  it("seeds the system prompt with the selected question while keeping base prompt unchanged when omitted", () => {
    const base = "Eres un entrevistador técnico.";
    expect(buildPracticeSystemPrompt(base, null)).toBe(base);

    const seeded = buildPracticeSystemPrompt(base, sampleQuestion);
    expect(seeded.startsWith(base)).toBe(true);
    expect(seeded).toContain(sampleQuestion.topic);
    expect(seeded).toContain(sampleQuestion.text);
    expect(seeded).toContain(START_MESSAGE);
  });
});

describe("PracticeApp draft recovery and key availability", () => {
  beforeEach(() => {
    mockUseDynamicModule.mockReset();
    mockUseSessionDraft.mockReset();
    mockUseSessionDraft.mockReturnValue(null);
  });

  it("keeps KeyStep interactive during chat when idle, and locks it when busy or in feedback", () => {
    expect(isKeyStepDisabled("setup", false)).toBe(false);
    expect(isKeyStepDisabled("setup", true)).toBe(true);
    expect(isKeyStepDisabled("chat", false)).toBe(false);
    expect(isKeyStepDisabled("chat", true)).toBe(true);
    expect(isKeyStepDisabled("feedback", false)).toBe(true);
    expect(isKeyStepDisabled("feedback", true)).toBe(true);
  });

  it("allows URL parameter sync only during setup before the user picks a mode or resumes", () => {
    expect(shouldApplyUrlSync("setup", false)).toBe(true);
    expect(shouldApplyUrlSync("setup", true)).toBe(false);
    expect(shouldApplyUrlSync("chat", false)).toBe(false);
    expect(shouldApplyUrlSync("chat", true)).toBe(false);
    expect(shouldApplyUrlSync("feedback", false)).toBe(false);
  });

  it("resolves missing-key alerts for the active provider and clears them once a key is stored", () => {
    expect(resolvePracticeError(null, false, "anthropic")).toEqual({
      activeError: null,
      isMissingKeyError: false,
    });

    expect(resolvePracticeError({ kind: "missing-key" }, false, "anthropic")).toEqual({
      activeError: formatMissingKeyMessage("anthropic"),
      isMissingKeyError: true,
    });
    expect(formatMissingKeyMessage("anthropic")).toContain("Anthropic (Claude)");

    expect(resolvePracticeError({ kind: "missing-key" }, true, "anthropic")).toEqual({
      activeError: null,
      isMissingKeyError: false,
    });

    expect(
      resolvePracticeError({ kind: "message", text: "Error de red" }, false, "openai"),
    ).toEqual({
      activeError: "Error de red",
      isMissingKeyError: false,
    });
  });

  it("keeps Retomar sesión enabled even when no API key is stored", () => {
    mockUseSessionDraft.mockReturnValue({
      mode: "rentabilidad",
      provider: "anthropic",
      messages: [
        { role: "user", content: START_MESSAGE },
        { role: "assistant", content: "Caso ficticio: un gimnasio." },
        { role: "user", content: "Separaría ingresos y costes." },
      ],
      seconds: 75,
      notes: "Margen bruto",
      savedAt: "2026-12-30T10:00:00.000Z",
    });
    mockUseDynamicModule
      .mockReturnValueOnce(makeState({ status: "loading" }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "idle" }));

    const out = renderToStaticMarkup(<PracticeApp />);
    expect(out).toContain("Tienes una sesión sin terminar");
    expect(out).toMatch(/<button(?![^>]*disabled)[^>]*>Retomar sesión<\/button>/);
    expect(out).toMatch(/<button[^>]*disabled[^>]*>Empezar la práctica<\/button>/);
  });
});
