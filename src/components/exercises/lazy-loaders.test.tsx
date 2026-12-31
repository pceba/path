import { Children, isValidElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/Button";
import type { DynamicModuleState } from "@/components/ui/useDynamicModule";

interface HookHarness {
  states: unknown[];
  refs: Array<{ current: unknown }>;
  effects: Array<{ deps?: unknown[]; cleanup?: (() => void) | void }>;
  pendingEffects: Array<() => void>;
  cursor: { state: number; ref: number; effect: number };
  stateUpdates: number;
}

function createHarness(): HookHarness {
  return {
    states: [],
    refs: [],
    effects: [],
    pendingEffects: [],
    cursor: { state: 0, ref: 0, effect: 0 },
    stateUpdates: 0,
  };
}

function depsChanged(prev: unknown[] | undefined, next: unknown[] | undefined): boolean {
  if (!prev || !next || prev.length !== next.length) return true;
  return next.some((v, i) => !Object.is(v, prev[i]));
}

let activeHarness: HookHarness | null = null;

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useState<T>(initial: T | (() => T)) {
      if (!activeHarness) return actual.useState(initial);
      const h = activeHarness;
      const idx = h.cursor.state++;
      if (!(idx in h.states)) {
        h.states[idx] = typeof initial === "function" ? (initial as () => T)() : initial;
      }
      const setState = (next: T | ((prev: T) => T)) => {
        const prev = h.states[idx] as T;
        const value = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        if (!Object.is(prev, value)) {
          h.states[idx] = value;
          h.stateUpdates++;
        }
      };
      return [h.states[idx] as T, setState] as const;
    },
    useRef<T>(initial: T) {
      if (!activeHarness) return actual.useRef(initial);
      const h = activeHarness;
      const idx = h.cursor.ref++;
      if (!(idx in h.refs)) {
        h.refs[idx] = { current: initial };
      }
      return h.refs[idx] as { current: T };
    },
    useEffect(fn: () => (() => void) | void, deps?: unknown[]) {
      if (!activeHarness) return actual.useEffect(fn, deps);
      const h = activeHarness;
      const idx = h.cursor.effect++;
      const prev = h.effects[idx];
      if (!prev || depsChanged(prev.deps, deps)) {
        h.pendingEffects.push(() => {
          prev?.cleanup?.();
          const cleanup = fn();
          h.effects[idx] = { deps, cleanup };
        });
      }
    },
  };
});

const mockUseDynamicModule = vi.fn();

vi.mock("@/components/ui/useDynamicModule", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/ui/useDynamicModule")>();
  return {
    ...actual,
    useDynamicModule: (...args: unknown[]) => mockUseDynamicModule(...args),
  };
});

import { LazyExerciseLoader } from "./LazyExerciseLoader";
import { LazyExhibitDrill } from "./LazyExhibitDrill";
import { LazyFlashcardDrill } from "./LazyFlashcardDrill";
import { LazyMathDrill } from "./LazyMathDrill";
import { SimulatorMount, type SimulatorKind } from "./SimulatorMount";

async function flushMicrotasks() {
  for (let i = 0; i < 6; i++) {
    await Promise.resolve();
  }
}

function renderWithHarness<T>(fn: () => T, harness: HookHarness): T {
  activeHarness = harness;
  harness.cursor = { state: 0, ref: 0, effect: 0 };
  harness.pendingEffects = [];
  try {
    const output = fn();
    const toRun = harness.pendingEffects.splice(0);
    for (const run of toRun) run();
    return output;
  } finally {
    activeHarness = null;
  }
}

function unmountHarness(harness: HookHarness) {
  for (const eff of harness.effects) {
    eff?.cleanup?.();
  }
  harness.effects = [];
}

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

  it("applies ExerciseLoadingShell base padding and var(--radius-xl) border radius while loading", () => {
    mockUseDynamicModule.mockReturnValue(makeState({ status: "loading" }));
    const out = renderToStaticMarkup(<LazyMathDrill />);
    expect(out).toContain("border-radius:var(--radius-xl)");
    expect(out).toContain("padding:var(--space-6)");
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

describe("LazyExerciseLoader", () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    mockUseDynamicModule.mockReset();
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      Reflect.deleteProperty(globalThis, "window");
    } else {
      Object.defineProperty(globalThis, "window", {
        value: originalWindow,
        configurable: true,
        writable: true,
      });
    }
    vi.unstubAllGlobals();
  });

  it("defers loading with IntersectionObserver (rootMargin 200px 0px) and enables on intersect", () => {
    let observerCallback: IntersectionObserverCallback | undefined;
    let observerOptions: IntersectionObserverInit | undefined;
    const observe = vi.fn();
    const disconnect = vi.fn();

    class FakeIntersectionObserver {
      constructor(cb: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        observerCallback = cb;
        observerOptions = options;
      }
      observe = observe;
      disconnect = disconnect;
    }

    vi.stubGlobal("window", { IntersectionObserver: FakeIntersectionObserver });
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);

    const FakeExercise = () => <div>Listo</div>;
    const loader = vi.fn(async () => FakeExercise);
    mockUseDynamicModule.mockReturnValue(makeState({ status: "idle" }));

    const harness = createHarness();
    const fakeEl = {} as HTMLDivElement;
    // Pre-populate containerRef so the effect observes the element.
    harness.refs[0] = { current: fakeEl };

    renderWithHarness(
      () =>
        LazyExerciseLoader({
          loader,
          deferUntilVisible: true,
          loadingMessage: "Cargando...",
          errorMessage: "Error",
        }),
      harness,
    );

    expect(mockUseDynamicModule).toHaveBeenLastCalledWith(loader, { enabled: false });
    expect(observerOptions).toEqual({ rootMargin: "200px 0px" });
    expect(observe).toHaveBeenCalledWith(fakeEl);

    // Non-intersecting entries do not trigger load.
    observerCallback?.(
      [{ isIntersecting: false } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    expect(harness.stateUpdates).toBe(0);

    // Intersecting entry disconnects observer and enables loading.
    observerCallback?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    expect(disconnect).toHaveBeenCalledTimes(1);

    renderWithHarness(
      () =>
        LazyExerciseLoader({
          loader,
          deferUntilVisible: true,
          loadingMessage: "Cargando...",
          errorMessage: "Error",
        }),
      harness,
    );
    expect(mockUseDynamicModule).toHaveBeenLastCalledWith(loader, { enabled: true });

    unmountHarness(harness);
  });

  it("falls back asynchronously via Promise.resolve() when IntersectionObserver is unavailable and cancels on unmount", async () => {
    vi.stubGlobal("window", {});
    const FakeExercise = () => <div>Listo</div>;
    const loader = vi.fn(async () => FakeExercise);
    mockUseDynamicModule.mockReturnValue(makeState({ status: "idle" }));

    // 1. Stays mounted: fallback enables loading asynchronously.
    const mountedHarness = createHarness();
    renderWithHarness(
      () =>
        LazyExerciseLoader({
          loader,
          deferUntilVisible: true,
          loadingMessage: "Cargando...",
          errorMessage: "Error",
        }),
      mountedHarness,
    );
    expect(mockUseDynamicModule).toHaveBeenLastCalledWith(loader, { enabled: false });
    expect(mountedHarness.stateUpdates).toBe(0);

    await flushMicrotasks();
    expect(mountedHarness.stateUpdates).toBe(1);

    renderWithHarness(
      () =>
        LazyExerciseLoader({
          loader,
          deferUntilVisible: true,
          loadingMessage: "Cargando...",
          errorMessage: "Error",
        }),
      mountedHarness,
    );
    expect(mockUseDynamicModule).toHaveBeenLastCalledWith(loader, { enabled: true });
    unmountHarness(mountedHarness);

    // 2. Unmounts before microtask settles: fallback state update is cancelled.
    const unmountedHarness = createHarness();
    renderWithHarness(
      () =>
        LazyExerciseLoader({
          loader,
          deferUntilVisible: true,
          loadingMessage: "Cargando...",
          errorMessage: "Error",
        }),
      unmountedHarness,
    );
    unmountHarness(unmountedHarness);
    await flushMicrotasks();
    expect(unmountedHarness.stateUpdates).toBe(0);
  });
});
