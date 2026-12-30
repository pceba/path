import { afterEach, describe, expect, it, vi } from "vitest";

interface HookHarness {
  states: unknown[];
  effects: Array<{ deps?: unknown[]; cleanup?: (() => void) | void }>;
  pendingEffects: Array<() => void>;
  callbacks: Array<{ fn: unknown; deps?: unknown[] }>;
  cursor: { state: number; effect: number; callback: number };
  stateUpdates: number;
}

function createHarness(): HookHarness {
  return {
    states: [],
    effects: [],
    pendingEffects: [],
    callbacks: [],
    cursor: { state: 0, effect: 0, callback: 0 },
    stateUpdates: 0,
  };
}

let currentHarness: HookHarness = createHarness();

function depsChanged(prev: unknown[] | undefined, next: unknown[] | undefined): boolean {
  if (!prev || !next || prev.length !== next.length) return true;
  return next.some((v, i) => !Object.is(v, prev[i]));
}

vi.mock("react", () => ({
  useState<T>(initial: T | (() => T)) {
    const h = currentHarness;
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
}));

import { useDynamicModule, type DynamicModuleOptions } from "./useDynamicModule";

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

function mountHook<T>(initialLoader: () => Promise<T>, initialOptions?: DynamicModuleOptions) {
  const harness = createHarness();
  let loader = initialLoader;
  let options = initialOptions;

  function Render() {
    currentHarness = harness;
    harness.cursor = { state: 0, effect: 0, callback: 0 };
    harness.pendingEffects = [];
    const result = useDynamicModule(loader, options);
    const toRun = harness.pendingEffects.splice(0);
    for (const run of toRun) run();
    return result;
  }

  function rerender(nextLoader = loader, nextOptions = options) {
    loader = nextLoader;
    options = nextOptions;
    return Render();
  }

  function unmount() {
    for (const eff of harness.effects) {
      eff?.cleanup?.();
    }
    harness.effects = [];
  }

  return { render: Render, rerender, unmount, harness };
}

describe("useDynamicModule", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("transitions from loading to ready when the loader resolves", async () => {
    const deferred = createDeferred<string>();
    const loader = vi.fn(() => deferred.promise);
    const hook = mountHook(loader);

    const first = hook.render();
    expect(first.status).toBe("loading");
    expect(first.value).toBeNull();
    expect(first.error).toBeNull();
    await flushMicrotasks();
    expect(loader).toHaveBeenCalledTimes(1);

    deferred.resolve("loaded-module");
    await flushMicrotasks();

    const ready = hook.render();
    expect(ready.status).toBe("ready");
    expect(ready.value).toBe("loaded-module");
    expect(ready.error).toBeNull();
    // Re-rendering does not invoke the loader again.
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("transitions to error on rejection and recovers cleanly on retry", async () => {
    const firstAttempt = createDeferred<string>();
    const secondAttempt = createDeferred<string>();
    const loader = vi
      .fn<() => Promise<string>>()
      .mockReturnValueOnce(firstAttempt.promise)
      .mockReturnValueOnce(secondAttempt.promise);

    const hook = mountHook(loader);
    expect(hook.render().status).toBe("loading");

    const boom = new Error("ChunkLoadError");
    firstAttempt.reject(boom);
    await flushMicrotasks();

    const failed = hook.render();
    expect(failed.status).toBe("error");
    expect(failed.value).toBeNull();
    expect(failed.error).toBe(boom);

    failed.retry();
    const retrying = hook.render();
    expect(retrying.status).toBe("loading");
    expect(retrying.error).toBeNull();
    await flushMicrotasks();
    expect(loader).toHaveBeenCalledTimes(2);

    secondAttempt.resolve("recovered");
    await flushMicrotasks();

    const recovered = hook.render();
    expect(recovered.status).toBe("ready");
    expect(recovered.value).toBe("recovered");
    expect(recovered.error).toBeNull();
  });

  it("catches synchronous throws from a loader", async () => {
    const loader = vi.fn<() => Promise<string>>(() => {
      throw new Error("sync failure");
    });

    const hook = mountHook(loader);
    expect(hook.render().status).toBe("loading");
    await flushMicrotasks();

    const failed = hook.render();
    expect(failed.status).toBe("error");
    expect(failed.error).toBeInstanceOf(Error);
  });

  it("defers loading while enabled is false and keeps cached value if disabled later", async () => {
    const deferred = createDeferred<string>();
    const loader = vi.fn(() => deferred.promise);
    const hook = mountHook(loader, { enabled: false });

    const idle = hook.render();
    expect(idle.status).toBe("idle");
    expect(idle.value).toBeNull();
    expect(loader).not.toHaveBeenCalled();

    const loading = hook.rerender(loader, { enabled: true });
    expect(loading.status).toBe("loading");
    await flushMicrotasks();
    expect(loader).toHaveBeenCalledTimes(1);

    deferred.resolve("cached");
    await flushMicrotasks();

    expect(hook.render().status).toBe("ready");

    // Toggling enabled back to false keeps the loaded module cached.
    const stillReady = hook.rerender(loader, { enabled: false });
    expect(stillReady.status).toBe("ready");
    expect(stillReady.value).toBe("cached");
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("resets cleanly when loader changes and ignores stale in-flight resolutions", async () => {
    const first = createDeferred<string>();
    const second = createDeferred<string>();
    const loaderA = vi.fn(() => first.promise);
    const loaderB = vi.fn(() => second.promise);

    const hook = mountHook(loaderA);
    expect(hook.render().status).toBe("loading");

    // Switch loader before loaderA settles.
    const switched = hook.rerender(loaderB);
    expect(switched.status).toBe("loading");
    expect(switched.value).toBeNull();

    // Stale resolution from loaderA must be ignored.
    first.resolve("stale-A");
    await flushMicrotasks();
    const afterStale = hook.render();
    expect(afterStale.status).toBe("loading");
    expect(afterStale.value).toBeNull();

    second.resolve("fresh-B");
    await flushMicrotasks();
    const readyB = hook.render();
    expect(readyB.status).toBe("ready");
    expect(readyB.value).toBe("fresh-B");
  });

  it("cancels pending updates when unmounted before resolution or rejection", async () => {
    const resolveDeferred = createDeferred<string>();
    const hook1 = mountHook(() => resolveDeferred.promise);
    hook1.render();
    const updatesBefore1 = hook1.harness.stateUpdates;
    hook1.unmount();
    resolveDeferred.resolve("late");
    await flushMicrotasks();
    expect(hook1.harness.stateUpdates).toBe(updatesBefore1);

    const rejectDeferred = createDeferred<string>();
    const hook2 = mountHook(() => rejectDeferred.promise);
    hook2.render();
    const updatesBefore2 = hook2.harness.stateUpdates;
    hook2.unmount();
    rejectDeferred.reject(new Error("late-failure"));
    await flushMicrotasks();
    expect(hook2.harness.stateUpdates).toBe(updatesBefore2);
  });
});
