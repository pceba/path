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

import { LazyExhibitDrill } from "./LazyExhibitDrill";
import { LazyFlashcardDrill } from "./LazyFlashcardDrill";
import { SimulatorMount, type SimulatorKind } from "./SimulatorMount";

function makeState<T>(overrides: Partial<DynamicModuleState<T>> = {}): DynamicModuleState<T> {
  return {
    status: "loading",
    value: null,
    error: null,
    retry: vi.fn(),
    ...overrides,
  };
}

describe("SimulatorMount", () => {
  beforeEach(() => {
    mockUseDynamicModule.mockReset();
  });

  it("renders the existing Spanish loading status while loading", () => {
    mockUseDynamicModule.mockReturnValue(makeState({ status: "loading" }));
    const out = renderToStaticMarkup(<SimulatorMount kind="consultoria" />);
    expect(out).toContain('role="status"');
    expect(out).toContain("Cargando simulador interactivo...");
  });

  it("renders a Spanish alert Notice and Reintentar button on load error", () => {
    const retry = vi.fn();
    mockUseDynamicModule.mockReturnValue(
      makeState({ status: "error", error: new Error("chunk failed"), retry }),
    );
    const out = renderToStaticMarkup(<SimulatorMount kind="banca" />);
    expect(out).toMatch(/class="[^"]*alert[^"]*"/);
    expect(out).toContain("No se ha podido cargar el simulador interactivo.");
    expect(out).toContain("Reintentar");
    expect(out).not.toContain("Cargando simulador interactivo...");
  });

  it("renders the loaded simulator component when ready", () => {
    const FakeSim = () => <section data-testid="fake-sim">Simulador listo</section>;
    mockUseDynamicModule.mockReturnValue(makeState({ status: "ready", value: FakeSim }));
    const out = renderToStaticMarkup(<SimulatorMount kind="pe" />);
    expect(out).toContain("Simulador listo");
  });

  it("passes a distinct stable loader per simulator kind across all 7 kinds", () => {
    const kinds: SimulatorKind[] = [
      "consultoria",
      "banca",
      "pe",
      "emprendimiento",
      "big-law",
      "ia",
      "data-science",
    ];
    mockUseDynamicModule.mockReturnValue(makeState({ status: "loading" }));

    const loaders = kinds.map((kind) => {
      renderToStaticMarkup(<SimulatorMount kind={kind} />);
      return mockUseDynamicModule.mock.lastCall?.[0];
    });

    expect(new Set(loaders).size).toBe(7);
    // Re-rendering with the same kind reuses the same loader reference.
    renderToStaticMarkup(<SimulatorMount kind="consultoria" />);
    expect(mockUseDynamicModule.mock.lastCall?.[0]).toBe(loaders[0]);
  });
});

describe("LazyExhibitDrill", () => {
  beforeEach(() => {
    mockUseDynamicModule.mockReset();
  });

  it("renders the existing Spanish loading status while loading", () => {
    mockUseDynamicModule.mockReturnValue(makeState({ status: "loading" }));
    const out = renderToStaticMarkup(<LazyExhibitDrill />);
    expect(out).toContain('role="status"');
    expect(out).toContain("Cargando gráficos interactivos...");
  });

  it("renders a Spanish alert Notice and Reintentar button on load error", () => {
    mockUseDynamicModule.mockReturnValue(
      makeState({ status: "error", error: new Error("chunk failed") }),
    );
    const out = renderToStaticMarkup(<LazyExhibitDrill />);
    expect(out).toMatch(/class="[^"]*alert[^"]*"/);
    expect(out).toContain("No se han podido cargar los gráficos interactivos.");
    expect(out).toContain("Reintentar");
    expect(out).not.toContain("Cargando gráficos interactivos...");
  });

  it("renders the loaded ExhibitDrill component when ready", () => {
    const FakeDrill = () => <div>Gráficos listos</div>;
    mockUseDynamicModule.mockReturnValue(makeState({ status: "ready", value: FakeDrill }));
    expect(renderToStaticMarkup(<LazyExhibitDrill />)).toContain("Gráficos listos");
  });
});

describe("LazyFlashcardDrill", () => {
  beforeEach(() => {
    mockUseDynamicModule.mockReset();
  });

  it("renders the existing Spanish loading status while loading", () => {
    mockUseDynamicModule.mockReturnValue(makeState({ status: "loading" }));
    const out = renderToStaticMarkup(<LazyFlashcardDrill />);
    expect(out).toContain('role="status"');
    expect(out).toContain("Cargando tarjetas de repaso activo...");
  });

  it("renders a Spanish alert Notice and Reintentar button on load error", () => {
    mockUseDynamicModule.mockReturnValue(
      makeState({ status: "error", error: new Error("chunk failed") }),
    );
    const out = renderToStaticMarkup(<LazyFlashcardDrill />);
    expect(out).toMatch(/class="[^"]*alert[^"]*"/);
    expect(out).toContain("No se han podido cargar las tarjetas de repaso activo.");
    expect(out).toContain("Reintentar");
    expect(out).not.toContain("Cargando tarjetas de repaso activo...");
  });

  it("renders the loaded FlashcardDrill component when ready", () => {
    const FakeDrill = () => <div>Tarjetas listas</div>;
    mockUseDynamicModule.mockReturnValue(makeState({ status: "ready", value: FakeDrill }));
    expect(renderToStaticMarkup(<LazyFlashcardDrill />)).toContain("Tarjetas listas");
  });
});
