import type { RefObject } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

interface HookHarness {
  effects: Array<{ deps?: unknown[]; cleanup?: (() => void) | void }>;
  pendingEffects: Array<() => void>;
  cursor: number;
}

function createHarness(): HookHarness {
  return {
    effects: [],
    pendingEffects: [],
    cursor: 0,
  };
}

let currentHarness: HookHarness = createHarness();

function depsChanged(prev: unknown[] | undefined, next: unknown[] | undefined): boolean {
  if (!prev || !next || prev.length !== next.length) return true;
  return next.some((v, i) => !Object.is(v, prev[i]));
}

vi.mock("react", () => ({
  useEffect(fn: () => (() => void) | void, deps?: unknown[]) {
    const h = currentHarness;
    const idx = h.cursor++;
    const prev = h.effects[idx];
    if (!prev || depsChanged(prev.deps, deps)) {
      h.pendingEffects.push(() => {
        prev?.cleanup?.();
        const cleanup = fn();
        h.effects[idx] = { deps, cleanup };
      });
    }
  },
}));

import { useTopStickyInset } from "./useTopStickyInset";

interface MockResizeObserver {
  callback: ResizeObserverCallback;
  observed: Set<Element>;
  disconnected: boolean;
}

const resizeObservers: MockResizeObserver[] = [];

class FakeResizeObserver {
  private readonly record: MockResizeObserver;

  constructor(callback: ResizeObserverCallback) {
    this.record = { callback, observed: new Set(), disconnected: false };
    resizeObservers.push(this.record);
  }

  observe(target: Element) {
    this.record.observed.add(target);
  }

  unobserve(target: Element) {
    this.record.observed.delete(target);
  }

  disconnect() {
    this.record.disconnected = true;
    this.record.observed.clear();
  }
}

function triggerResizeObservers() {
  for (const ro of resizeObservers) {
    if (!ro.disconnected && ro.observed.size > 0) {
      ro.callback([], ro as unknown as ResizeObserver);
    }
  }
}

function createFakeRoot() {
  const props = new Map<string, string>();
  return {
    props,
    style: {
      setProperty: vi.fn((name: string, value: string) => {
        props.set(name, value);
      }),
      removeProperty: vi.fn((name: string) => {
        props.delete(name);
      }),
      getPropertyValue: (name: string) => props.get(name) ?? "",
    },
  };
}

function createFakeElement(height: number) {
  return { offsetHeight: height } as unknown as HTMLElement & { offsetHeight: number };
}

function mountHook(initialRef: RefObject<HTMLElement | null>, initialActive = true) {
  const harness = createHarness();
  let ref = initialRef;
  let active = initialActive;

  function Render() {
    currentHarness = harness;
    harness.cursor = 0;
    harness.pendingEffects = [];
    useTopStickyInset(ref, active);
    const toRun = harness.pendingEffects.splice(0);
    for (const run of toRun) run();
  }

  function rerender(nextRef = ref, nextActive = active) {
    ref = nextRef;
    active = nextActive;
    Render();
  }

  function unmount() {
    for (const eff of harness.effects) {
      eff?.cleanup?.();
    }
    harness.effects = [];
  }

  return { render: Render, rerender, unmount };
}

describe("useTopStickyInset", () => {
  let root: ReturnType<typeof createFakeRoot>;
  let resizeListeners: Set<() => void>;

  beforeEach(() => {
    resizeObservers.length = 0;
    root = createFakeRoot();
    resizeListeners = new Set();

    vi.stubGlobal("document", { documentElement: root });
    vi.stubGlobal("window", {
      addEventListener: vi.fn((event: string, listener: () => void) => {
        if (event === "resize") resizeListeners.add(listener);
      }),
      removeEventListener: vi.fn((event: string, listener: () => void) => {
        if (event === "resize") resizeListeners.delete(listener);
      }),
    });
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("publishes --top-sticky-h on mount, updates on resize, and removes it on unmount", () => {
    const el = createFakeElement(46);
    const hook = mountHook({ current: el });

    hook.render();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("46px");

    // Simulate 200% text zoom increasing the sticky bar height.
    el.offsetHeight = 72;
    triggerResizeObservers();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("72px");

    // Unmounting disconnects the observer and removes the CSS custom property.
    hook.unmount();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("");
    expect(resizeObservers[0]?.disconnected).toBe(true);
    expect(resizeListeners.size).toBe(0);
  });

  it("removes --top-sticky-h when hidden (0px) and restores it when shown again", () => {
    const el = createFakeElement(81);
    const hook = mountHook({ current: el });

    hook.render();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("81px");

    // Simulate responsive breakpoint hiding the sticky container (display: none -> offsetHeight 0).
    el.offsetHeight = 0;
    triggerResizeObservers();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("");
    expect(root.style.removeProperty).toHaveBeenCalledWith("--top-sticky-h");

    // Resizing back across the breakpoint restores the height via window resize or ResizeObserver.
    el.offsetHeight = 84;
    for (const listener of resizeListeners) listener();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("84px");

    hook.unmount();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("");
  });

  it("aggregates multiple concurrent registrants without clobbering on unmount", () => {
    const barEl = createFakeElement(46);
    const tableHeadEl = createFakeElement(81);
    const first = mountHook({ current: barEl });
    const second = mountHook({ current: tableHeadEl });

    first.render();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("46px");

    second.render();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("127px");

    // Unmounting the first bar leaves the second registrant's height intact.
    first.unmount();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("81px");

    // Unmounting the last bar clears the custom property completely.
    second.unmount();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("");
  });

  it("cleans up when active toggles to false and re-registers when active returns to true", () => {
    const el = createFakeElement(81);
    const ref: RefObject<HTMLElement | null> = { current: el };
    const hook = mountHook(ref, true);

    hook.render();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("81px");

    // E.g. CompareView drops below MIN selected industries and unmounts <thead>.
    ref.current = null;
    hook.rerender(ref, false);
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("");

    // Re-selecting a second industry mounts a fresh <thead>.
    const nextEl = createFakeElement(90);
    ref.current = nextEl;
    hook.rerender(ref, true);
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("90px");

    hook.unmount();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("");
  });

  it("falls back gracefully when ResizeObserver is unavailable", () => {
    vi.stubGlobal("ResizeObserver", undefined);
    const el = createFakeElement(46);
    const hook = mountHook({ current: el });

    hook.render();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("46px");

    el.offsetHeight = 52;
    for (const listener of resizeListeners) listener();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("52px");

    hook.unmount();
    expect(root.style.getPropertyValue("--top-sticky-h")).toBe("");
  });
});
