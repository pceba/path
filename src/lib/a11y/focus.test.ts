import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RefObject } from "react";

// Minimal hook harness so we can exercise the real React hooks in Vitest's node environment
// without adding jsdom or @testing-library/react as dependencies.
interface HookHarness {
  refs: Array<{ current: unknown }>;
  effects: Array<{ deps: unknown[] | undefined; ran: boolean; fn: () => void | (() => void) }>;
  callbacks: Array<{ deps: unknown[]; fn: unknown }>;
  refIndex: number;
  effectIndex: number;
  cbIndex: number;
  pendingEffects: Array<() => void>;
}

let harness: HookHarness;

function resetHarness() {
  harness = {
    refs: [],
    effects: [],
    callbacks: [],
    refIndex: 0,
    effectIndex: 0,
    cbIndex: 0,
    pendingEffects: [],
  };
}

function depsChanged(prev: unknown[] | undefined, next: unknown[] | undefined): boolean {
  if (prev === undefined || next === undefined) return true;
  if (prev.length !== next.length) return true;
  return next.some((v, i) => !Object.is(v, prev[i]));
}

vi.mock("react", () => ({
  useRef: <T>(initial: T) => {
    const idx = harness.refIndex++;
    if (!(idx in harness.refs)) {
      harness.refs[idx] = { current: initial };
    }
    return harness.refs[idx] as { current: T };
  },
  useCallback: <T>(fn: T, deps: unknown[]) => {
    const idx = harness.cbIndex++;
    const prev = harness.callbacks[idx];
    if (!prev || depsChanged(prev.deps, deps)) {
      harness.callbacks[idx] = { deps, fn };
    }
    return harness.callbacks[idx]!.fn as T;
  },
  useEffect: (fn: () => void | (() => void), deps?: unknown[]) => {
    const idx = harness.effectIndex++;
    const prev = harness.effects[idx];
    if (!prev || depsChanged(prev.deps, deps)) {
      harness.effects[idx] = { deps, ran: false, fn };
      harness.pendingEffects.push(() => {
        fn();
      });
    }
  },
}));

import {
  focusElement,
  focusHeading,
  focusHeadingFallback,
  isFocusableElement,
  nextRovingIndex,
  pickRemovalTargetId,
  resolveDismissFallback,
  useDismissFocus,
  useFocusOnTransition,
  useListRemovalFocus,
  useReturnFocus,
} from "./focus";

function renderHook<T>(fn: () => T): T {
  harness.refIndex = 0;
  harness.effectIndex = 0;
  harness.cbIndex = 0;
  harness.pendingEffects = [];
  const result = fn();
  const queued = harness.pendingEffects.splice(0);
  for (const effect of queued) effect();
  return result;
}

function makeFakeElement(opts: { isConnected?: boolean; disabled?: boolean } = {}) {
  const focus = vi.fn();
  const select = vi.fn();
  return {
    focus,
    select,
    isConnected: opts.isConnected ?? true,
    disabled: opts.disabled ?? false,
  } as unknown as HTMLElement & {
    focus: ReturnType<typeof vi.fn>;
    select: ReturnType<typeof vi.fn>;
  };
}

describe("focus helpers", () => {
  it("checks focusability safely for null, disconnected, and disabled elements", () => {
    expect(isFocusableElement(null)).toBe(false);
    expect(isFocusableElement(undefined)).toBe(false);
    expect(isFocusableElement({})).toBe(false);
    expect(isFocusableElement(makeFakeElement({ isConnected: false }))).toBe(false);
    expect(isFocusableElement(makeFakeElement({ disabled: true }))).toBe(false);
    expect(isFocusableElement(makeFakeElement())).toBe(true);
  });

  it("focusElement calls focus with options only when focusable", () => {
    const el = makeFakeElement();
    expect(focusElement(el, { preventScroll: true })).toBe(true);
    expect(el.focus).toHaveBeenCalledWith({ preventScroll: true });

    const disabled = makeFakeElement({ disabled: true });
    expect(focusElement(disabled)).toBe(false);
    expect(disabled.focus).not.toHaveBeenCalled();
  });

  it("focusHeading sets tabindex='-1' when missing on a non-tabbable element and forwards options", () => {
    const attrs = new Map<string, string>();
    const heading = {
      ...makeFakeElement(),
      tabIndex: -1,
      hasAttribute: vi.fn((name: string) => attrs.has(name)),
      setAttribute: vi.fn((name: string, value: string) => {
        attrs.set(name, value);
      }),
    };

    expect(focusHeading(heading, { preventScroll: true })).toBe(true);
    expect(heading.setAttribute).toHaveBeenCalledWith("tabindex", "-1");
    expect(heading.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("focusHeading preserves existing tabindex and skips non-negative tabIndex or invalid targets", () => {
    const withAttr = {
      ...makeFakeElement(),
      tabIndex: -1,
      hasAttribute: vi.fn(() => true),
      setAttribute: vi.fn(),
    };
    expect(focusHeading(withAttr, { preventScroll: true })).toBe(true);
    expect(withAttr.setAttribute).not.toHaveBeenCalled();
    expect(withAttr.focus).toHaveBeenCalledWith({ preventScroll: true });

    const nativelyFocusable = {
      ...makeFakeElement(),
      tabIndex: 0,
      hasAttribute: vi.fn(() => false),
      setAttribute: vi.fn(),
    };
    expect(focusHeading(nativelyFocusable)).toBe(true);
    expect(nativelyFocusable.setAttribute).not.toHaveBeenCalled();
    expect(nativelyFocusable.focus).toHaveBeenCalledWith();

    expect(focusHeading(null)).toBe(false);
    expect(focusHeading(makeFakeElement({ isConnected: false }))).toBe(false);
  });

  it("focusHeadingFallback is SSR-safe in Node", () => {
    expect(focusHeadingFallback()).toBeNull();
  });

  it("pickRemovalTargetId selects next sibling, previous sibling at tail, or null when empty", () => {
    expect(pickRemovalTargetId(["b", "c"], 0)).toBe("b");
    expect(pickRemovalTargetId(["a", "c"], 1)).toBe("c");
    expect(pickRemovalTargetId(["a", "b"], 2)).toBe("b");
    expect(pickRemovalTargetId([], 0)).toBeNull();
  });

  it("nextRovingIndex wraps forward, backward, Home, and End in default 'both' mode", () => {
    expect(nextRovingIndex("ArrowRight", 0, 3)).toBe(1);
    expect(nextRovingIndex("ArrowRight", 2, 3)).toBe(0);
    expect(nextRovingIndex("ArrowDown", 1, 3)).toBe(2);
    expect(nextRovingIndex("ArrowDown", 2, 3, "both")).toBe(0);
    expect(nextRovingIndex("ArrowLeft", 2, 3)).toBe(1);
    expect(nextRovingIndex("ArrowLeft", 0, 3)).toBe(2);
    expect(nextRovingIndex("ArrowUp", 1, 3)).toBe(0);
    expect(nextRovingIndex("ArrowUp", 0, 3, "both")).toBe(2);
    expect(nextRovingIndex("Home", 2, 3)).toBe(0);
    expect(nextRovingIndex("End", 0, 3)).toBe(2);
  });

  it("nextRovingIndex supports 'horizontal' mode without intercepting vertical arrows", () => {
    expect(nextRovingIndex("ArrowRight", 0, 3, "horizontal")).toBe(1);
    expect(nextRovingIndex("ArrowRight", 2, 3, "horizontal")).toBe(0);
    expect(nextRovingIndex("ArrowLeft", 0, 3, "horizontal")).toBe(2);
    expect(nextRovingIndex("ArrowLeft", 1, 3, "horizontal")).toBe(0);
    expect(nextRovingIndex("Home", 2, 3, "horizontal")).toBe(0);
    expect(nextRovingIndex("End", 0, 3, "horizontal")).toBe(2);
    expect(nextRovingIndex("ArrowUp", 1, 3, "horizontal")).toBeNull();
    expect(nextRovingIndex("ArrowDown", 1, 3, "horizontal")).toBeNull();
  });

  it("nextRovingIndex returns null for unhandled keys, wraps single-item lists to 0, and returns null for empty lists", () => {
    expect(nextRovingIndex("Enter", 0, 3)).toBeNull();
    expect(nextRovingIndex(" ", 1, 3)).toBeNull();
    expect(nextRovingIndex("Tab", 0, 3, "horizontal")).toBeNull();
    expect(nextRovingIndex("Escape", 0, 3)).toBeNull();

    // Single-item list wraps to 0
    expect(nextRovingIndex("ArrowRight", 0, 1)).toBe(0);
    expect(nextRovingIndex("ArrowLeft", 0, 1)).toBe(0);
    expect(nextRovingIndex("ArrowDown", 0, 1)).toBe(0);
    expect(nextRovingIndex("ArrowUp", 0, 1)).toBe(0);
    expect(nextRovingIndex("Home", 0, 1)).toBe(0);
    expect(nextRovingIndex("End", 0, 1)).toBe(0);
    expect(nextRovingIndex("ArrowRight", 0, 1, "horizontal")).toBe(0);
    expect(nextRovingIndex("ArrowDown", 0, 1, "horizontal")).toBeNull();

    // Empty or invalid counts return null
    expect(nextRovingIndex("ArrowRight", 0, 0)).toBeNull();
    expect(nextRovingIndex("ArrowLeft", 0, 0)).toBeNull();
    expect(nextRovingIndex("Home", 0, 0)).toBeNull();
    expect(nextRovingIndex("End", 0, 0)).toBeNull();
    expect(nextRovingIndex("ArrowRight", 0, -1, "horizontal")).toBeNull();
  });
});

describe("useFocusOnTransition", () => {
  beforeEach(resetHarness);

  it("skips initial mount and focuses target when transitionKey changes", () => {
    const heading = makeFakeElement();
    const ref: RefObject<HTMLElement | null> = { current: heading };

    renderHook(() => useFocusOnTransition("step-0", ref));
    expect(heading.focus).not.toHaveBeenCalled();

    renderHook(() => useFocusOnTransition("step-1", ref));
    expect(heading.focus).toHaveBeenCalledTimes(1);

    // Same key does not re-focus
    renderHook(() => useFocusOnTransition("step-1", ref));
    expect(heading.focus).toHaveBeenCalledTimes(1);

    // Returning to step-0 focuses again
    renderHook(() => useFocusOnTransition("step-0", ref));
    expect(heading.focus).toHaveBeenCalledTimes(2);
  });

  it("respects enabled: false and shouldFocus predicates", () => {
    const el = makeFakeElement();
    const ref: RefObject<HTMLElement | null> = { current: el };

    renderHook(() => useFocusOnTransition(false, ref, { enabled: false }));
    renderHook(() => useFocusOnTransition(true, ref, { enabled: false }));
    expect(el.focus).not.toHaveBeenCalled();

    let allow = false;
    renderHook(() => useFocusOnTransition(false, ref, { shouldFocus: () => allow }));
    expect(el.focus).not.toHaveBeenCalled();

    allow = true;
    renderHook(() => useFocusOnTransition(true, ref, { shouldFocus: () => allow }));
    expect(el.focus).toHaveBeenCalledTimes(1);
  });
});

describe("useReturnFocus", () => {
  beforeEach(resetHarness);

  it("focuses initialFocusRef on open and returns focus to triggerRef on close", () => {
    const trigger = makeFakeElement();
    const panel = makeFakeElement();
    const fallback = makeFakeElement();
    const triggerRef: RefObject<HTMLElement | null> = { current: trigger };
    const panelRef: RefObject<HTMLElement | null> = { current: panel };
    const fallbackRef: RefObject<HTMLElement | null> = { current: fallback };

    // Initial mount closed: no focus
    renderHook(() => useReturnFocus(false, triggerRef, fallbackRef, { initialFocusRef: panelRef }));
    expect(trigger.focus).not.toHaveBeenCalled();
    expect(panel.focus).not.toHaveBeenCalled();

    // Open: focuses panel
    renderHook(() => useReturnFocus(true, triggerRef, fallbackRef, { initialFocusRef: panelRef }));
    expect(panel.focus).toHaveBeenCalledTimes(1);
    expect(trigger.focus).not.toHaveBeenCalled();

    // Close: returns focus to trigger
    renderHook(() => useReturnFocus(false, triggerRef, fallbackRef, { initialFocusRef: panelRef }));
    expect(trigger.focus).toHaveBeenCalledTimes(1);
    expect(fallback.focus).not.toHaveBeenCalled();
  });

  it("falls back to fallbackRef when trigger is disconnected or disabled on close", () => {
    const trigger = makeFakeElement({ isConnected: true });
    const fallback = makeFakeElement();
    const triggerRef: RefObject<HTMLElement | null> = { current: trigger };
    const fallbackRef: RefObject<HTMLElement | null> = { current: fallback };

    renderHook(() => useReturnFocus(true, triggerRef, fallbackRef));
    // Simulate trigger unmounting before close
    triggerRef.current = makeFakeElement({ isConnected: false });
    renderHook(() => useReturnFocus(false, triggerRef, fallbackRef));

    expect(fallback.focus).toHaveBeenCalledTimes(1);
  });

  it("waits one microtask for a temporarily disabled connected trigger before falling back", async () => {
    const trigger = makeFakeElement({ isConnected: true, disabled: true });
    const fallback = makeFakeElement();
    const triggerRef: RefObject<HTMLElement | null> = { current: trigger };
    const fallbackRef: RefObject<HTMLElement | null> = { current: fallback };

    renderHook(() => useReturnFocus(true, triggerRef, fallbackRef));
    renderHook(() => useReturnFocus(false, triggerRef, fallbackRef));
    // Simulate a sibling store subscriber re-enabling the button synchronously after passive effects.
    (trigger as unknown as { disabled: boolean }).disabled = false;

    await Promise.resolve();
    expect(trigger.focus).toHaveBeenCalledTimes(1);
    expect(fallback.focus).not.toHaveBeenCalled();
  });

  it("falls back after the microtask when a connected trigger stays disabled", async () => {
    const trigger = makeFakeElement({ isConnected: true, disabled: true });
    const fallback = makeFakeElement();
    const triggerRef: RefObject<HTMLElement | null> = { current: trigger };
    const fallbackRef: RefObject<HTMLElement | null> = { current: fallback };

    renderHook(() => useReturnFocus(true, triggerRef, fallbackRef));
    renderHook(() => useReturnFocus(false, triggerRef, fallbackRef));

    await Promise.resolve();
    expect(trigger.focus).not.toHaveBeenCalled();
    expect(fallback.focus).toHaveBeenCalledTimes(1);
  });

  it("uses getFallback when both triggerRef and fallbackRef are empty", () => {
    const lazy = makeFakeElement();
    const emptyRef: RefObject<HTMLElement | null> = { current: null };

    renderHook(() => useReturnFocus(true, emptyRef, undefined, { getFallback: () => lazy }));
    renderHook(() => useReturnFocus(false, emptyRef, undefined, { getFallback: () => lazy }));

    expect(lazy.focus).toHaveBeenCalledTimes(1);
  });

  it("skips focus restoration when shouldReturnFocus returns false (route-suppression no-op)", () => {
    const lazy = makeFakeElement();
    const emptyRef: RefObject<HTMLElement | null> = { current: null };
    const getFallback = vi.fn(() => lazy);

    renderHook(() =>
      useReturnFocus(true, emptyRef, undefined, {
        preventScroll: true,
        shouldReturnFocus: () => false,
        getFallback,
      }),
    );
    renderHook(() =>
      useReturnFocus(false, emptyRef, undefined, {
        preventScroll: true,
        shouldReturnFocus: () => false,
        getFallback,
      }),
    );

    expect(getFallback).not.toHaveBeenCalled();
    expect(lazy.focus).not.toHaveBeenCalled();
  });

  it("forwards preventScroll to getFallback when shouldReturnFocus returns true", () => {
    const lazy = makeFakeElement();
    const emptyRef: RefObject<HTMLElement | null> = { current: null };
    let dismissedByUser = false;

    const shouldReturnFocus = () => {
      if (!dismissedByUser) return false;
      dismissedByUser = false;
      return true;
    };

    renderHook(() =>
      useReturnFocus(true, emptyRef, undefined, {
        preventScroll: true,
        shouldReturnFocus,
        getFallback: () => lazy,
      }),
    );

    dismissedByUser = true;
    renderHook(() =>
      useReturnFocus(false, emptyRef, undefined, {
        preventScroll: true,
        shouldReturnFocus,
        getFallback: () => lazy,
      }),
    );

    expect(lazy.focus).toHaveBeenCalledTimes(1);
    expect(lazy.focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(dismissedByUser).toBe(false);
  });
});

describe("useListRemovalFocus", () => {
  beforeEach(resetHarness);

  it("focuses next sibling, previous sibling for last row, and fallback when empty", () => {
    const map = new Map<string, ReturnType<typeof makeFakeElement>>([
      ["a", makeFakeElement()],
      ["b", makeFakeElement()],
      ["c", makeFakeElement()],
    ]);
    const fallback = makeFakeElement();
    const fallbackRef: RefObject<HTMLElement | null> = { current: fallback };

    let ids = ["a", "b", "c"];
    const api = renderHook(() => useListRemovalFocus(ids, (id) => map.get(id), fallbackRef));

    // Delete middle item "b" -> focuses next sibling "c"
    api.recordRemoval("b");
    ids = ["a", "c"];
    renderHook(() => useListRemovalFocus(ids, (id) => map.get(id), fallbackRef));
    expect(map.get("c")!.focus).toHaveBeenCalledTimes(1);

    // Delete last item "c" -> focuses previous sibling "a"
    api.recordRemoval("c");
    ids = ["a"];
    renderHook(() => useListRemovalFocus(ids, (id) => map.get(id), fallbackRef));
    expect(map.get("a")!.focus).toHaveBeenCalledTimes(1);

    // Delete final item "a" -> focuses fallback heading
    api.recordRemoval("a");
    ids = [];
    renderHook(() => useListRemovalFocus(ids, (id) => map.get(id), fallbackRef));
    expect(fallback.focus).toHaveBeenCalledTimes(1);
  });

  it("cancels pending focus transfer when cancelRemoval is called", () => {
    const map = new Map<string, ReturnType<typeof makeFakeElement>>([
      ["a", makeFakeElement()],
      ["b", makeFakeElement()],
    ]);
    const fallback = makeFakeElement();
    const fallbackRef: RefObject<HTMLElement | null> = { current: fallback };

    let ids = ["a", "b"];
    const api = renderHook(() => useListRemovalFocus(ids, (id) => map.get(id), fallbackRef));

    api.recordRemoval("a");
    api.cancelRemoval();
    ids = ["b"];
    renderHook(() => useListRemovalFocus(ids, (id) => map.get(id), fallbackRef));
    expect(map.get("b")!.focus).not.toHaveBeenCalled();
  });
});

describe("resolveDismissFallback", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is SSR-safe and returns null when document is undefined", () => {
    expect(
      resolveDismissFallback({ selectors: ["button"], fallbackIds: ["contenido"] }),
    ).toBeNull();
  });

  it("resolves selectors in order within document or a scoped root", () => {
    const firstBtn = makeFakeElement();
    const scopedInput = makeFakeElement();
    const querySelector = vi.fn((selector: string) =>
      selector === "header button" ? firstBtn : null,
    );
    const getElementById = vi.fn();

    vi.stubGlobal("document", { querySelector, getElementById });

    expect(
      resolveDismissFallback({
        selectors: ["header a[href]", "header button"],
        fallbackIds: ["contenido"],
      }),
    ).toBe(firstBtn);
    expect(getElementById).not.toHaveBeenCalled();

    const scopedRoot = {
      querySelector: vi.fn((selector: string) => (selector === "input" ? scopedInput : null)),
    } as unknown as ParentNode;

    expect(
      resolveDismissFallback({
        root: scopedRoot,
        selectors: ["input"],
        includeHeadingFallback: false,
      }),
    ).toBe(scopedInput);
  });

  it("falls back to fallbackIds with tabindex=-1 and then to focusHeadingFallback", () => {
    const setMainAttr = vi.fn();
    const main = {
      id: "contenido",
      tabIndex: -1,
      hasAttribute: vi.fn(() => false),
      setAttribute: setMainAttr,
      focus: vi.fn(),
    } as unknown as HTMLElement;

    vi.stubGlobal("document", {
      querySelector: vi.fn(() => null),
      getElementById: vi.fn((id: string) => (id === "contenido" ? main : null)),
    });

    expect(resolveDismissFallback({ selectors: ["header a"], fallbackIds: ["contenido"] })).toBe(
      main,
    );
    expect(setMainAttr).toHaveBeenCalledWith("tabindex", "-1");

    const setHeadingAttr = vi.fn();
    const heading = {
      tagName: "H1",
      tabIndex: -1,
      hasAttribute: vi.fn(() => false),
      setAttribute: setHeadingAttr,
      focus: vi.fn(),
    } as unknown as HTMLElement;

    vi.stubGlobal("document", {
      querySelector: vi.fn((selector: string) => (selector === "main h1, h1" ? heading : null)),
      getElementById: vi.fn(() => null),
    });

    expect(resolveDismissFallback({ selectors: ["header a"], fallbackIds: ["contenido"] })).toBe(
      heading,
    );
    expect(setHeadingAttr).toHaveBeenCalledWith("tabindex", "-1");

    expect(
      resolveDismissFallback({
        selectors: ["header a"],
        fallbackIds: ["contenido"],
        includeHeadingFallback: false,
      }),
    ).toBeNull();
  });
});

describe("useDismissFocus", () => {
  beforeEach(resetHarness);

  it("skips initial mount and skips non-user hide transitions", () => {
    const target = makeFakeElement();
    const targetRef: RefObject<HTMLElement | null> = { current: target };
    const getFallback = vi.fn(() => makeFakeElement());

    renderHook(() => useDismissFocus(true, targetRef, { getFallback }));
    expect(target.focus).not.toHaveBeenCalled();

    // Hide without calling markDismissed (e.g. route change or external storage update)
    renderHook(() => useDismissFocus(false, targetRef, { getFallback }));
    expect(target.focus).not.toHaveBeenCalled();
    expect(getFallback).not.toHaveBeenCalled();
  });

  it("focuses targetRef on user-initiated dismiss with preventScroll enabled by default", () => {
    const target = makeFakeElement();
    const targetRef: RefObject<HTMLElement | null> = { current: target };

    const api = renderHook(() => useDismissFocus(true, targetRef));
    api.markDismissed();
    renderHook(() => useDismissFocus(false, targetRef));

    expect(target.focus).toHaveBeenCalledTimes(1);
    expect(target.focus).toHaveBeenCalledWith({ preventScroll: true });

    // Re-showing and hiding without user dismiss does not re-trigger focus
    renderHook(() => useDismissFocus(true, targetRef));
    renderHook(() => useDismissFocus(false, targetRef));
    expect(target.focus).toHaveBeenCalledTimes(1);
  });

  it("falls back to getFallback when targetRef is omitted or unavailable and respects cancelDismiss", () => {
    const fallback = makeFakeElement();
    const getFallback = vi.fn(() => fallback);

    const api = renderHook(() => useDismissFocus(true, undefined, { getFallback }));
    api.markDismissed();
    api.cancelDismiss();
    renderHook(() => useDismissFocus(false, undefined, { getFallback }));
    expect(fallback.focus).not.toHaveBeenCalled();

    renderHook(() => useDismissFocus(true, undefined, { getFallback }));
    api.markDismissed();
    renderHook(() => useDismissFocus(false, undefined, { getFallback }));
    expect(fallback.focus).toHaveBeenCalledTimes(1);
    expect(fallback.focus).toHaveBeenCalledWith({ preventScroll: true });
  });
});
