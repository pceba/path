import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DynamicModuleState } from "@/components/ui/useDynamicModule";

const mockUseDynamicModule = vi.fn();

vi.mock("@/components/ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/ui")>();
  return {
    ...actual,
    useDynamicModule: (...args: unknown[]) => mockUseDynamicModule(...args),
  };
});

import { getMode } from "@/lib/practice/modes";
import { downloadPracticeTranscript, PracticeApp } from "./PracticeApp";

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
  });

  it("renders a Spanish alert Notice and Reintentar when HistoryPanel fails to load", () => {
    mockUseDynamicModule
      // 1st call: HistoryPanel
      .mockReturnValueOnce(makeState({ status: "error", error: new Error("chunk failed") }))
      // 2nd call: FeedbackCards (deferred)
      .mockReturnValueOnce(makeState({ status: "idle" }))
      // 3rd call: demo-feedback (deferred)
      .mockReturnValueOnce(makeState({ status: "idle" }));

    const out = renderToStaticMarkup(<PracticeApp />);
    expect(out).toMatch(/class="[^"]*alert[^"]*"/);
    expect(out).toContain("No se ha podido cargar tu historial de sesiones.");
    expect(out).toContain("Reintentar");
  });

  it("renders HistoryPanel when loaded and defers FeedbackCards and demo-feedback in setup", () => {
    const FakeHistory = () => <section>Tu progreso listo</section>;
    mockUseDynamicModule
      .mockReturnValueOnce(makeState({ status: "ready", value: FakeHistory }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "idle" }));

    const out = renderToStaticMarkup(<PracticeApp />);
    expect(out).toContain("Tu progreso listo");
    expect(mockUseDynamicModule).toHaveBeenCalledTimes(3);
    expect(mockUseDynamicModule.mock.calls[1]?.[1]).toEqual({ enabled: false });
    expect(mockUseDynamicModule.mock.calls[2]?.[1]).toEqual({ enabled: false });
  });

  it("returns false without throwing when transcript dynamic import rejects", async () => {
    const ok = await downloadPracticeTranscript(
      "consultoria",
      getMode("consultoria"),
      [{ role: "user", content: "Hola" }],
      null,
      () => Promise.reject(new Error("ChunkLoadError")),
    );
    expect(ok).toBe(false);
  });
});
