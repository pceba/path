import { Children, isValidElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui";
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
import { LazyMathDrill } from "./LazyMathDrill";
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

describe("LazyMathDrill", () => {
  beforeEach(() => {
    mockUseDynamicModule.mockReset();
  });

  it("renders the existing Spanish loading status with 30rem placeholder while loading", () => {
    mockUseDynamicModule.mockReturnValue(makeState({ status: "loading" }));
    const out = renderToStaticMarkup(<LazyMathDrill />);
    expect(out).toContain('role="status"');
    expect(out).toContain("min-block-size:30rem");
    expect(out).toContain("Cargando gimnasio de cálculo mental...");
    // Loads immediately without deferring via options.
    expect(mockUseDynamicModule).toHaveBeenCalledTimes(1);
    expect(mockUseDynamicModule.mock.lastCall?.[1]).toBeUndefined();
  });

  it("renders a Spanish alert Notice and Reintentar button on load error", () => {
    const retry = vi.fn();
    mockUseDynamicModule.mockReturnValue(
      makeState({ status: "error", error: new Error("chunk failed"), retry }),
    );
    const out = renderToStaticMarkup(<LazyMathDrill />);
    expect(out).toMatch(/class="[^"]*alert[^"]*"/);
    expect(out).toContain(
      "No se ha podido cargar el gimnasio de cálculo mental. Revisa tu conexión e inténtalo de nuevo.",
    );
    expect(out).toContain("Reintentar");
    expect(out).not.toContain("Cargando gimnasio de cálculo mental...");
  });

  it("wires Reintentar to retry and recovers to the ready state", () => {
    const FakeDrill = ({ initialSeed }: { initialSeed?: number }) => (
      <div data-seed={initialSeed}>Gimnasio listo ({initialSeed ?? "default"})</div>
    );

    let state: DynamicModuleState<typeof FakeDrill> = makeState({
      status: "error",
      error: new Error("chunk failed"),
    });
    const retry = vi.fn(() => {
      state = makeState({ status: "ready", value: FakeDrill, retry });
    });
    state = { ...state, retry };
    mockUseDynamicModule.mockImplementation(() => state);

    const errorTree = LazyMathDrill({ initialSeed: 42 }) as ReactElement<{
      children: ReactElement[];
    }>;
    const retryButton = Children.toArray(errorTree.props.children).find(
      (child): child is ReactElement<{ onClick?: () => void }> =>
        isValidElement(child) && child.type === Button,
    );

    expect(retryButton).toBeDefined();
    retryButton?.props.onClick?.();
    expect(retry).toHaveBeenCalledTimes(1);

    const recovered = renderToStaticMarkup(<LazyMathDrill initialSeed={42} />);
    expect(recovered).toContain('data-seed="42"');
    expect(recovered).toContain("Gimnasio listo (42)");
  });

  it("renders the loaded MathDrill component and forwards initialSeed when ready", () => {
    const FakeDrill = ({ initialSeed }: { initialSeed?: number }) => (
      <section data-seed={initialSeed}>Gimnasio cargado: {initialSeed}</section>
    );
    mockUseDynamicModule.mockReturnValue(makeState({ status: "ready", value: FakeDrill }));
    const out = renderToStaticMarkup(<LazyMathDrill initialSeed={777} />);
    expect(out).toContain('data-seed="777"');
    expect(out).toContain("Gimnasio cargado: 777");
  });
});
