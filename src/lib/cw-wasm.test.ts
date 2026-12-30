import { afterEach, describe, expect, it, vi } from "vitest";
import { toEngineError } from "./cw-wasm";

describe("loadEngine", () => {
  afterEach(() => {
    vi.resetModules();
    vi.doUnmock("@/lib/wasm/cw_wasm");
  });

  it("caches a single in-flight promise across concurrent and sequential calls", async () => {
    let resolveInit!: () => void;
    const init = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveInit = resolve;
        }),
    );
    const parse_cv = vi.fn();

    vi.doMock("@/lib/wasm/cw_wasm", () => ({
      default: init,
      parse_cv,
    }));

    const { loadEngine } = await import("./cw-wasm");
    const first = loadEngine();
    const second = loadEngine();

    expect(second).toBe(first);

    await vi.waitFor(() => {
      expect(init).toHaveBeenCalledTimes(1);
    });
    resolveInit();

    const [engineA, engineB] = await Promise.all([first, second]);
    const engineC = await loadEngine();

    expect(engineA).toBe(engineB);
    expect(engineC).toBe(engineA);
    expect(engineA.parse_cv).toBe(parse_cv);
    expect(init).toHaveBeenCalledTimes(1);
  });

  it("resets the cached promise on initialization failure so the next call retries", async () => {
    const init = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("network blip"))
      .mockResolvedValueOnce(undefined);

    vi.doMock("@/lib/wasm/cw_wasm", () => ({
      default: init,
    }));

    const { loadEngine } = await import("./cw-wasm");

    await expect(loadEngine()).rejects.toThrow("network blip");
    expect(init).toHaveBeenCalledTimes(1);

    const engine = await loadEngine();
    expect(engine.default).toBe(init);
    expect(init).toHaveBeenCalledTimes(2);
  });

  it("resets the cached promise when dynamic import rejects so the next call retries", async () => {
    let attempt = 0;
    const init = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);

    vi.doMock("@/lib/wasm/cw_wasm", () => {
      attempt += 1;
      if (attempt === 1) {
        return Promise.reject(new Error("chunk load failed"));
      }
      return { default: init };
    });

    const { loadEngine } = await import("./cw-wasm");

    await expect(loadEngine()).rejects.toThrow();
    expect(attempt).toBe(1);

    const engine = await loadEngine();
    expect(attempt).toBe(2);
    expect(engine.default).toBe(init);
    expect(init).toHaveBeenCalledTimes(1);
  });

  it("shares one initialized engine across match and cv-review wrappers", async () => {
    const init = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    const parse_cv = vi.fn(() => JSON.stringify({ skills: [] }));
    const cv_sections = vi.fn(() =>
      JSON.stringify({
        kind: "txt",
        char_count: 12,
        sections: [{ heading: "Resumen", body: "Texto breve." }],
      }),
    );

    vi.doMock("@/lib/wasm/cw_wasm", () => ({
      default: init,
      parse_cv,
      cv_sections,
    }));

    const [{ parseCv }, { readCvSections }] = await Promise.all([
      import("@/components/match/engine"),
      import("@/lib/cv-review/engine"),
    ]);

    const bytes = new TextEncoder().encode("Texto breve.");
    await Promise.all([parseCv(bytes, "txt"), readCvSections(bytes, "txt")]);

    expect(init).toHaveBeenCalledTimes(1);
    expect(parse_cv).toHaveBeenCalledTimes(1);
    expect(cv_sections).toHaveBeenCalledTimes(1);
  });
});

describe("toEngineError", () => {
  it("wraps string errors directly into an Error instance", () => {
    const err = toEngineError("El PDF está vacío.");
    expect(err).toBeInstanceOf(Error);
    expect(err.message).toBe("El PDF está vacío.");
  });

  it("returns the Spanish fallback message for non-string errors", () => {
    for (const value of [new Error("internal"), null, undefined, 42, { reason: "bad" }]) {
      const err = toEngineError(value);
      expect(err).toBeInstanceOf(Error);
      expect(err.message).toBe("No se ha podido leer el archivo.");
    }
  });
});
