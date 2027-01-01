import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactElement, ReactNode } from "react";

// Minimal per-component hook harness so we can exercise StudyToolbar, ChapterNotesPanel,
// and useReturnFocus together in Vitest's node environment without adding jsdom or RTL.
interface ComponentHarness {
  refs: Array<{ current: unknown }>;
  states: unknown[];
  effects: Array<{
    deps: unknown[] | undefined;
    cleanup: (() => void) | void;
  }>;
  callbacks: Array<{ deps: unknown[]; fn: unknown }>;
  stores: Array<{ unsubscribe: () => void }>;
  ids: string[];
  refIndex: number;
  stateIndex: number;
  effectIndex: number;
  cbIndex: number;
  storeIndex: number;
  idIndex: number;
  pendingEffects: Array<() => void>;
  onStoreChange?: () => void;
}

let activeHarness: ComponentHarness | null = null;
let idCounter = 0;

function createHarness(onStoreChange?: () => void): ComponentHarness {
  return {
    refs: [],
    states: [],
    effects: [],
    callbacks: [],
    stores: [],
    ids: [],
    refIndex: 0,
    stateIndex: 0,
    effectIndex: 0,
    cbIndex: 0,
    storeIndex: 0,
    idIndex: 0,
    pendingEffects: [],
    onStoreChange,
  };
}

function currentHarness(): ComponentHarness {
  if (!activeHarness) {
    throw new Error("Hook called outside renderComponent");
  }
  return activeHarness;
}

function depsChanged(prev: unknown[] | undefined, next: unknown[] | undefined): boolean {
  if (prev === undefined || next === undefined) return true;
  if (prev.length !== next.length) return true;
  return next.some((v, i) => !Object.is(v, prev[i]));
}

vi.mock("react", () => ({
  useRef: <T,>(initial: T) => {
    const h = currentHarness();
    const idx = h.refIndex++;
    if (!(idx in h.refs)) {
      h.refs[idx] = { current: initial };
    }
    return h.refs[idx] as { current: T };
  },
  useState: <T,>(initial: T | (() => T)) => {
    const h = currentHarness();
    const idx = h.stateIndex++;
    if (!(idx in h.states)) {
      h.states[idx] = typeof initial === "function" ? (initial as () => T)() : initial;
    }
    const setState = (next: T | ((prev: T) => T)) => {
      h.states[idx] =
        typeof next === "function" ? (next as (prev: T) => T)(h.states[idx] as T) : next;
    };
    return [h.states[idx] as T, setState] as const;
  },
  useCallback: <T,>(fn: T, deps: unknown[]) => {
    const h = currentHarness();
    const idx = h.cbIndex++;
    const prev = h.callbacks[idx];
    if (!prev || depsChanged(prev.deps, deps)) {
      h.callbacks[idx] = { deps, fn };
    }
    return h.callbacks[idx]!.fn as T;
  },
  useEffect: (fn: () => void | (() => void), deps?: unknown[]) => {
    const h = currentHarness();
    const idx = h.effectIndex++;
    const prev = h.effects[idx];
    if (!prev || depsChanged(prev.deps, deps)) {
      h.pendingEffects.push(() => {
        if (prev?.cleanup) prev.cleanup();
        const cleanup = fn();
        h.effects[idx] = { deps, cleanup };
      });
    }
  },
  useId: () => {
    const h = currentHarness();
    const idx = h.idIndex++;
    if (!(idx in h.ids)) {
      h.ids[idx] = `test-id-${++idCounter}`;
    }
    return h.ids[idx]!;
  },
  useSyncExternalStore: <T,>(
    subscribe: (onStoreChange: () => void) => () => void,
    getSnapshot: () => T,
  ) => {
    const h = currentHarness();
    const idx = h.storeIndex++;
    if (!(idx in h.stores)) {
      const unsubscribe = subscribe(() => {
        h.onStoreChange?.();
      });
      h.stores[idx] = { unsubscribe };
    }
    return getSnapshot();
  },
}));

import { ChapterNotesPanel, StudyToolbar } from "./StudyToolbar";

type FakeElement = HTMLElement & {
  focus: ReturnType<typeof vi.fn>;
  isConnected: boolean;
  disabled: boolean;
};

function makeFakeElement(opts: { isConnected?: boolean; disabled?: boolean } = {}): FakeElement {
  return {
    focus: vi.fn(),
    isConnected: opts.isConnected ?? true,
    disabled: opts.disabled ?? false,
    hasAttribute: () => false,
    setAttribute: vi.fn(),
    tabIndex: -1,
  } as unknown as FakeElement;
}

type ElementWithProps = ReactElement<Record<string, unknown>> & {
  ref?: { current: unknown } | null;
};

function findElement(
  node: ReactNode,
  predicate: (el: ElementWithProps) => boolean,
): ElementWithProps | null {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElement(child, predicate);
      if (found) return found;
    }
    return null;
  }
  const el = node as ElementWithProps;
  if (el.props && predicate(el)) return el;
  if (el.props && "children" in el.props) {
    return findElement(el.props.children as ReactNode, predicate);
  }
  return null;
}

function getElementRef(el: ElementWithProps): { current: unknown } | null {
  const candidate = (el.props.ref ?? el.ref) as { current: unknown } | null | undefined;
  return candidate && typeof candidate === "object" && "current" in candidate ? candidate : null;
}

function renderComponent<T>(harness: ComponentHarness, render: () => T): T {
  harness.refIndex = 0;
  harness.stateIndex = 0;
  harness.effectIndex = 0;
  harness.cbIndex = 0;
  harness.storeIndex = 0;
  harness.idIndex = 0;
  harness.pendingEffects = [];
  activeHarness = harness;
  try {
    return render();
  } finally {
    activeHarness = null;
  }
}

function flushEffects(harness: ComponentHarness): void {
  const queued = harness.pendingEffects.splice(0);
  for (const run of queued) run();
}

function cleanupHarness(harness: ComponentHarness): void {
  for (const eff of harness.effects) {
    if (eff?.cleanup) eff.cleanup();
  }
  for (const store of harness.stores) {
    store.unsubscribe();
  }
}

function makeFakeWindow() {
  const target = new EventTarget();
  const storageMap = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => storageMap.get(key) ?? null,
    setItem: (key: string, value: string) => {
      storageMap.set(key, value);
    },
    removeItem: (key: string) => {
      storageMap.delete(key);
    },
    clear: () => {
      storageMap.clear();
    },
    get length() {
      return storageMap.size;
    },
    key: (index: number) => Array.from(storageMap.keys())[index] ?? null,
  };
  return {
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
    localStorage,
  };
}

function mountGuideStudy(initialNoteKey: string) {
  let noteKey = initialNoteKey;
  let toolbarTree: ReactNode = null;
  let panelTree: ReactNode = null;
  const triggerEl = makeFakeElement();

  let rendering = false;
  let rerenderQueued = false;

  const toolbarHarness = createHarness(() => scheduleRender());
  const panelHarness = createHarness(() => scheduleRender());

  const renderBoth = () => {
    const props = {
      noteKey,
      title: `Capítulo ${noteKey}`,
      href: `/industrias/${noteKey}`,
    };
    toolbarTree = renderComponent(toolbarHarness, () => StudyToolbar(props));
    panelTree = renderComponent(panelHarness, () => ChapterNotesPanel(props));

    const triggerBtn = findElement(
      toolbarTree,
      (el) =>
        el.type === "button" &&
        typeof el.props["aria-controls"] === "string" &&
        el.props["aria-controls"].startsWith("notas-"),
    );
    if (!triggerBtn) throw new Error("Expected Guardar trigger button");
    const refObj = getElementRef(triggerBtn);
    if (refObj && refObj.current === null) {
      refObj.current = triggerEl;
    }

    flushEffects(toolbarHarness);
    flushEffects(panelHarness);
  };

  const scheduleRender = () => {
    if (rendering) {
      rerenderQueued = true;
      return;
    }
    rendering = true;
    try {
      renderBoth();
      while (rerenderQueued) {
        rerenderQueued = false;
        renderBoth();
      }
    } finally {
      rendering = false;
    }
  };

  scheduleRender();

  const getGuardarButton = () => {
    const btn = findElement(
      toolbarTree,
      (el) =>
        el.type === "button" &&
        typeof el.props["aria-controls"] === "string" &&
        el.props["aria-controls"].startsWith("notas-"),
    );
    if (!btn) throw new Error("Expected Guardar trigger button");
    return btn;
  };

  const getCloseButton = () => {
    const btn = findElement(
      panelTree,
      (el) => el.type === "button" && el.props["aria-label"] === "Cerrar panel de notas",
    );
    if (!btn) throw new Error("Expected ChapterNotesPanel close button");
    return btn;
  };

  const getPanelSection = () => {
    const section = findElement(panelTree, (el) => el.type === "section");
    if (!section) throw new Error("Expected ChapterNotesPanel section");
    return section;
  };

  return {
    triggerEl,
    getToolbarTree: () => toolbarTree,
    clickGuardar: () => {
      const onClick = getGuardarButton().props.onClick as () => void;
      onClick();
    },
    clickClose: () => {
      const onClick = getCloseButton().props.onClick as () => void;
      onClick();
    },
    getTriggerExpanded: () => getGuardarButton().props["aria-expanded"] as boolean,
    getPanelHidden: () => getPanelSection().props.hidden as boolean,
    setNoteKey: (nextNoteKey: string) => {
      noteKey = nextNoteKey;
      scheduleRender();
    },
    unmount: () => {
      if (!(getPanelSection().props.hidden as boolean)) {
        const onClick = getCloseButton().props.onClick as () => void;
        onClick();
      }
      cleanupHarness(toolbarHarness);
      cleanupHarness(panelHarness);
    },
  };
}

describe("StudyToolbar controls", () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;

  beforeEach(() => {
    vi.stubGlobal("window", makeFakeWindow());
    vi.stubGlobal("document", {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      querySelector: () => null,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    }
    if (originalDocument === undefined) {
      delete (globalThis as { document?: unknown }).document;
    }
  });

  it("renders a visible Texto grande label beside aria-hidden A/A+ and toggles aria-pressed", () => {
    const mounted = mountGuideStudy("consultoria/text-size-label");
    try {
      const findTextSizeButton = () =>
        findElement(
          mounted.getToolbarTree(),
          (el) =>
            el.type === "button" &&
            Boolean(
              findElement(
                el,
                (child) => child.type === "span" && child.props.children === "Texto grande",
              ),
            ),
        );

      const sizeBtn = findTextSizeButton();
      expect(sizeBtn).not.toBeNull();
      expect(sizeBtn!.props["aria-pressed"]).toBe(false);

      const labelSpan = findElement(
        sizeBtn,
        (child) => child.type === "span" && child.props.children === "Texto grande",
      );
      expect(labelSpan).not.toBeNull();
      expect(labelSpan!.props.className).toBeUndefined();

      const srOnlySpan = findElement(
        sizeBtn,
        (child) => child.type === "span" && child.props.className === "sr-only",
      );
      expect(srOnlySpan).toBeNull();

      const markBefore = findElement(
        sizeBtn,
        (child) => child.type === "span" && child.props["aria-hidden"] === "true",
      );
      expect(markBefore).not.toBeNull();
      expect(markBefore!.props.children).toBe("A");

      (sizeBtn!.props.onClick as () => void)();

      const sizeBtnAfter = findTextSizeButton();
      expect(sizeBtnAfter!.props["aria-pressed"]).toBe(true);
      const markAfter = findElement(
        sizeBtnAfter,
        (child) => child.type === "span" && child.props["aria-hidden"] === "true",
      );
      expect(markAfter!.props.children).toBe("A+");
    } finally {
      mounted.unmount();
    }
  });

  it("marks Foco with the desktop-only responsive class and persists focusMode in localStorage", () => {
    const mounted = mountGuideStudy("consultoria/focus-responsive");
    try {
      const findFocusButton = () =>
        findElement(
          mounted.getToolbarTree(),
          (el) =>
            el.type === "button" &&
            Boolean(
              findElement(el, (child) => child.type === "span" && child.props.children === "Foco"),
            ),
        );

      const focusBtn = findFocusButton();
      expect(focusBtn).not.toBeNull();
      expect(focusBtn!.props["aria-pressed"]).toBe(false);
      expect(String(focusBtn!.props.className)).toContain("focusControl");

      (focusBtn!.props.onClick as () => void)();

      const focusBtnAfter = findFocusButton();
      expect(focusBtnAfter!.props["aria-pressed"]).toBe(true);
      expect(window.localStorage.getItem("path:study-prefs.v1")).toContain('"focusMode":true');
    } finally {
      mounted.unmount();
    }
  });
});

describe("StudyToolbar focus return", () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;

  beforeEach(() => {
    vi.stubGlobal("window", makeFakeWindow());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    }
    if (originalDocument === undefined) {
      delete (globalThis as { document?: unknown }).document;
    }
  });

  it("does not steal focus on initial closed mount", () => {
    const mounted = mountGuideStudy("consultoria/initial-closed");
    try {
      expect(mounted.getTriggerExpanded()).toBe(false);
      expect(mounted.getPanelHidden()).toBe(true);
      expect(mounted.triggerEl.focus).not.toHaveBeenCalled();
    } finally {
      mounted.unmount();
    }
  });

  it("moves focus back to the Guardar trigger button when closing ChapterNotesPanel via closeBtn", () => {
    const mounted = mountGuideStudy("consultoria/close-returns-focus");
    try {
      mounted.clickGuardar();
      expect(mounted.getTriggerExpanded()).toBe(true);
      expect(mounted.getPanelHidden()).toBe(false);
      expect(mounted.triggerEl.focus).not.toHaveBeenCalled();

      mounted.clickClose();
      expect(mounted.getTriggerExpanded()).toBe(false);
      expect(mounted.getPanelHidden()).toBe(true);
      expect(mounted.triggerEl.focus).toHaveBeenCalledTimes(1);
      // Omit preventScroll so the browser can scroll the trigger back into view.
      expect(mounted.triggerEl.focus).toHaveBeenCalledWith();
    } finally {
      mounted.unmount();
    }
  });

  it("does not steal focus when noteKey changes while the panel is open", () => {
    const mounted = mountGuideStudy("consultoria/chapter-a");
    try {
      mounted.clickGuardar();
      expect(mounted.getTriggerExpanded()).toBe(true);
      expect(mounted.getPanelHidden()).toBe(false);

      // Simulate client-side navigation to another chapter whose panel is closed.
      mounted.setNoteKey("consultoria/chapter-b");
      expect(mounted.getTriggerExpanded()).toBe(false);
      expect(mounted.getPanelHidden()).toBe(true);
      expect(mounted.triggerEl.focus).not.toHaveBeenCalled();

      // Opening and closing the new chapter's panel still restores focus normally.
      mounted.clickGuardar();
      expect(mounted.getTriggerExpanded()).toBe(true);
      mounted.clickClose();
      expect(mounted.getTriggerExpanded()).toBe(false);
      expect(mounted.triggerEl.focus).toHaveBeenCalledTimes(1);
    } finally {
      // Close chapter-a's open panel entry so module-level openPanels stays clean.
      mounted.setNoteKey("consultoria/chapter-a");
      mounted.unmount();
    }
  });

  it("falls back to focusHeadingFallback when the trigger button is disconnected on close", () => {
    const heading = makeFakeElement();
    vi.stubGlobal("document", {
      querySelector: (selector: string) => (selector === "main h1, h1" ? heading : null),
    });

    const mounted = mountGuideStudy("consultoria/fallback-heading");
    try {
      mounted.clickGuardar();
      expect(mounted.getTriggerExpanded()).toBe(true);

      mounted.triggerEl.isConnected = false;
      mounted.clickClose();

      expect(mounted.triggerEl.focus).not.toHaveBeenCalled();
      expect(heading.focus).toHaveBeenCalledTimes(1);
    } finally {
      mounted.unmount();
    }
  });
});
