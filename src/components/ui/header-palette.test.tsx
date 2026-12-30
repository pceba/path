import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComponentType } from "react";

interface HookHarness {
  states: unknown[];
  refs: Array<{ current: unknown }>;
  effects: Array<{ deps?: unknown[]; cleanup?: (() => void) | void }>;
  pendingEffects: Array<() => void>;
  callbacks: Array<{ fn: unknown; deps?: unknown[] }>;
  cursor: { state: number; ref: number; effect: number; callback: number };
}

function createHarness(): HookHarness {
  return {
    states: [],
    refs: [],
    effects: [],
    pendingEffects: [],
    callbacks: [],
    cursor: { state: 0, ref: 0, effect: 0, callback: 0 },
  };
}

let currentHarness: HookHarness = createHarness();

function depsChanged(prev: unknown[] | undefined, next: unknown[] | undefined): boolean {
  if (!prev || !next || prev.length !== next.length) return true;
  return next.some((v, i) => !Object.is(v, prev[i]));
}

const mockToast = vi.fn();

vi.mock("react", () => ({
  useState<T>(initial: T | (() => T)) {
    const h = currentHarness;
    const idx = h.cursor.state++;
    if (!(idx in h.states)) {
      h.states[idx] = typeof initial === "function" ? (initial as () => T)() : initial;
    }
    const setState = (next: T | ((prev: T) => T)) => {
      const prev = h.states[idx] as T;
      h.states[idx] = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
    };
    return [h.states[idx] as T, setState] as const;
  },
  useRef<T>(initial: T) {
    const h = currentHarness;
    const idx = h.cursor.ref++;
    if (!(idx in h.refs)) {
      h.refs[idx] = { current: initial };
    }
    return h.refs[idx] as { current: T };
  },
  useEffect(fn: () => (() => void) | void, deps?: unknown[]) {
    const h = currentHarness;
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
  useCallback<T extends (...args: never[]) => unknown>(fn: T, deps?: unknown[]): T {
    const h = currentHarness;
    const idx = h.cursor.callback++;
    const prev = h.callbacks[idx];
    if (!prev || depsChanged(prev.deps, deps)) {
      h.callbacks[idx] = { fn, deps };
    }
    return h.callbacks[idx]!.fn as T;
  },
  useSyncExternalStore: () => false,
}));

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("./Toast", () => ({ toast: (...args: unknown[]) => mockToast(...args) }));

import { PaletteHost, warmPalette } from "./Header";

type PaletteProps = { open: boolean; onClose: () => void };

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function flushMicrotasks() {
  for (let i = 0; i < 6; i++) {
    await Promise.resolve();
  }
}

function mountPaletteHost(loader: () => Promise<ComponentType<PaletteProps>>, onClose: () => void) {
  const harness = createHarness();
  let isOpen = true;

  function render(open = isOpen) {
    isOpen = open;
    currentHarness = harness;
    harness.cursor = { state: 0, ref: 0, effect: 0, callback: 0 };
    harness.pendingEffects = [];
    const el = PaletteHost({ open: isOpen, onClose, loader });
    const toRun = harness.pendingEffects.splice(0);
    for (const run of toRun) run();
    return el;
  }

  function unmount() {
    for (const eff of harness.effects) {
      eff?.cleanup?.();
    }
    harness.effects = [];
  }

  return { render, unmount };
}

describe("Header PaletteHost and warmPalette", () => {
  let rafQueue: Array<{ id: number; cb: FrameRequestCallback }> = [];
  let nextRafId = 1;

  beforeEach(() => {
    mockToast.mockReset();
    rafQueue = [];
    nextRafId = 1;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      const id = nextRafId++;
      rafQueue.push({ id, cb });
      return id;
    });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => {
      rafQueue = rafQueue.filter((item) => item.id !== id);
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("warmPalette swallows async rejections and sync throws silently", async () => {
    expect(() => warmPalette(() => Promise.reject(new Error("offline")))).not.toThrow();
    expect(() =>
      warmPalette(() => {
        throw new Error("sync boom");
      }),
    ).not.toThrow();
    await flushMicrotasks();
    expect(mockToast).not.toHaveBeenCalled();
  });

  it("preserves closed-to-open animation frame timing when CommandPalette loads", async () => {
    const FakePalette: ComponentType<PaletteProps> = () => null;
    const deferred = createDeferred<ComponentType<PaletteProps>>();
    const onClose = vi.fn();
    const host = mountPaletteHost(() => deferred.promise, onClose);

    expect(host.render(true)).toBeNull();

    deferred.resolve(FakePalette);
    await flushMicrotasks();

    // First render after load mounts the palette closed while rAF arms it.
    const mountedClosed = host.render(true);
    expect(mountedClosed?.props.open).toBe(false);
    expect(rafQueue).toHaveLength(1);

    // Next animation frame arms the palette so it transitions closed -> open.
    rafQueue[0]!.cb(16);
    const mountedOpen = host.render(true);
    expect(mountedOpen?.props.open).toBe(true);
    expect(mockToast).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("shows a Spanish toast, resets open state on failure, and retries on next open", async () => {
    const FakePalette: ComponentType<PaletteProps> = () => null;
    const first = createDeferred<ComponentType<PaletteProps>>();
    const second = createDeferred<ComponentType<PaletteProps>>();
    const loader = vi
      .fn<() => Promise<ComponentType<PaletteProps>>>()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const onClose = vi.fn();
    const host = mountPaletteHost(loader, onClose);

    host.render(true);
    first.reject(new Error("ChunkLoadError"));
    await flushMicrotasks();

    // Render after rejection triggers toast + onClose reset.
    expect(host.render(true)).toBeNull();
    expect(mockToast).toHaveBeenCalledWith("No se pudo cargar la búsqueda. Inténtalo de nuevo.");
    expect(onClose).toHaveBeenCalledTimes(1);

    // Parent closes palette in response to onClose().
    host.render(false);

    // User clicks Buscar or presses Ctrl/Cmd+K again -> triggers retry().
    host.render(true);
    host.render(true);
    await flushMicrotasks();
    expect(loader).toHaveBeenCalledTimes(2);

    second.resolve(FakePalette);
    await flushMicrotasks();

    const closedFrame = host.render(true);
    expect(closedFrame?.props.open).toBe(false);
    rafQueue[0]!.cb(16);
    expect(host.render(true)?.props.open).toBe(true);
  });

  it("does not show a toast if the palette was closed before a load failure settled", async () => {
    const deferred = createDeferred<ComponentType<PaletteProps>>();
    const onClose = vi.fn();
    const host = mountPaletteHost(() => deferred.promise, onClose);

    host.render(true);
    host.render(false);
    deferred.reject(new Error("network drop"));
    await flushMicrotasks();

    host.render(false);
    expect(mockToast).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("cancels pending animation frame on unmount", async () => {
    const FakePalette: ComponentType<PaletteProps> = () => null;
    const deferred = createDeferred<ComponentType<PaletteProps>>();
    const host = mountPaletteHost(() => deferred.promise, vi.fn());

    host.render(true);
    deferred.resolve(FakePalette);
    await flushMicrotasks();
    host.render(true);
    expect(rafQueue).toHaveLength(1);

    host.unmount();
    expect(rafQueue).toHaveLength(0);
  });
});
