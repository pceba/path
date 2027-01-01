import { createElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_PROFILE, saveProfile } from "@/components/match/profile-store";
import { Button } from "@/components/ui/Button";
import { clearAnnouncements, LiveRegionHost } from "@/components/ui/LiveRegion";
import { ROUTES } from "@/components/ui/site-data";
import { markChapterRead } from "@/lib/guide/progress";
import {
  dismissOnboarding,
  loadState,
  markStepDone,
  ONBOARDING_KEY,
  restoreOnboarding,
} from "@/lib/onboarding/state";
import { saveLocal } from "@/lib/tracker/store";
import { EMPTY_DRAFT } from "@/lib/tracker/types";

interface HookHarness {
  states: unknown[];
  refs: Array<{ current: unknown }>;
  effects: Array<{ deps?: unknown[]; cleanup?: (() => void) | void }>;
  pendingEffects: Array<() => void>;
  subscriptions: Array<{ subscribe: (cb: () => void) => () => void; unsub?: () => void }>;
  cursor: { state: number; ref: number; effect: number; store: number };
  onStoreChange?: () => void;
}

let activeHarness: HookHarness | null = null;

function depsChanged(prev: unknown[] | undefined, next: unknown[] | undefined): boolean {
  if (!prev || !next || prev.length !== next.length) return true;
  return next.some((v, i) => !Object.is(v, prev[i]));
}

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
    useSyncExternalStore<T>(
      subscribe: (onStoreChange: () => void) => () => void,
      getSnapshot: () => T,
      getServerSnapshot?: () => T,
    ) {
      if (!activeHarness) {
        return actual.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
      }
      const h = activeHarness;
      const idx = h.cursor.store++;
      if (!h.subscriptions[idx]) {
        const unsub = subscribe(() => {
          h.onStoreChange?.();
        });
        h.subscriptions[idx] = { subscribe, unsub };
      }
      return getSnapshot();
    },
  };
});

import {
  getOnboardingViewModel,
  OnboardingCard,
  readDetectedSteps,
  STEP_LINKS,
  type OnboardingCardProps,
} from "./OnboardingCard";

class MemoryStorage implements Storage {
  private store = new Map<string, string>();
  get length() {
    return this.store.size;
  }
  clear() {
    this.store.clear();
  }
  getItem(key: string) {
    return this.store.get(key) ?? null;
  }
  key(index: number) {
    return [...this.store.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.store.delete(key);
  }
  setItem(key: string, value: string) {
    this.store.set(key, value);
  }
}

class FakeWindow extends EventTarget {
  localStorage: Storage;
  constructor(storage: Storage) {
    super();
    this.localStorage = storage;
  }
}

describe("OnboardingCard detection and deep links", () => {
  let storage: MemoryStorage;

  beforeEach(() => {
    storage = new MemoryStorage();
    vi.stubGlobal("window", new FakeWindow(storage));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("maps every step directly to its canonical ROUTES destination instead of /empezar", () => {
    expect(STEP_LINKS.diagnostico.href).toBe(ROUTES.diagnostic);
    expect(STEP_LINKS.guia.href).toBe(ROUTES.industries);
    expect(STEP_LINKS.encaje.href).toBe(ROUTES.fit);
    expect(STEP_LINKS.candidatura.href).toBe(ROUTES.tracker);
    for (const link of Object.values(STEP_LINKS)) {
      expect(link.href).not.toBe(ROUTES.start);
    }
  });

  it("auto-detects diagnostico from target_industries or path.onboarding.v1", () => {
    expect(readDetectedSteps({ remoteApplications: 0, hasTargetIndustries: false })).toEqual({});
    expect(readDetectedSteps({ remoteApplications: 0, hasTargetIndustries: true })).toEqual({
      diagnostico: true,
    });

    markStepDone("diagnostico");
    const view = getOnboardingViewModel(
      loadState(),
      readDetectedSteps({ remoteApplications: 0, hasTargetIndustries: false }),
    );
    expect(view.done.has("diagnostico")).toBe(true);
    expect(view.next).toBe("guia");
    expect(view.nextAction).toEqual({ label: "Elegir una guía", href: ROUTES.industries });
  });

  it("auto-detects guia from path:guide-read when at least one chapter is read", () => {
    markChapterRead("consultoria", "como-funciona");
    const detected = readDetectedSteps({ remoteApplications: 0, hasTargetIndustries: true });
    expect(detected).toEqual({ diagnostico: true, guia: true });

    const view = getOnboardingViewModel(loadState(), detected);
    expect(view.done.size).toBe(2);
    expect(view.next).toBe("encaje");
    expect(view.nextAction).toEqual({ label: "Probar Encaje", href: ROUTES.fit });
  });

  it("auto-detects encaje from local profile and candidatura from local or synced applications", () => {
    saveProfile({ ...EMPTY_PROFILE, skills: ["SQL"] });
    const detectedLocalOnly = readDetectedSteps({
      remoteApplications: 0,
      hasTargetIndustries: true,
    });
    expect(detectedLocalOnly.encaje).toBe(true);
    expect(detectedLocalOnly.candidatura).toBeUndefined();

    markChapterRead("consultoria", "como-funciona");
    const beforeTracker = getOnboardingViewModel(
      loadState(),
      readDetectedSteps({ remoteApplications: 0, hasTargetIndustries: true }),
    );
    expect(beforeTracker.next).toBe("candidatura");
    expect(beforeTracker.nextAction).toEqual({
      label: "Añadir una candidatura",
      href: ROUTES.tracker,
    });

    const withRemote = getOnboardingViewModel(
      loadState(),
      readDetectedSteps({ remoteApplications: 1, hasTargetIndustries: true }),
    );
    expect(withRemote.done.size).toBe(4);
    expect(withRemote.completed).toBe(true);
    expect(withRemote.next).toBeNull();
    expect(withRemote.nextAction).toBeNull();

    saveLocal([
      {
        ...EMPTY_DRAFT,
        id: "local-1",
        firm: "McKinsey",
        role: "Business Analyst",
        stage: "enviada",
        created_at: "2026-12-01T00:00:00.000Z",
        updated_at: "2026-12-01T00:00:00.000Z",
      },
    ]);
    const withLocal = getOnboardingViewModel(
      loadState(),
      readDetectedSteps({ remoteApplications: 0, hasTargetIndustries: true }),
    );
    expect(withLocal.done.has("candidatura")).toBe(true);
    expect(withLocal.completed).toBe(true);
  });

  it("tracks local dismissal and restore cleanly", () => {
    dismissOnboarding();
    const dismissedView = getOnboardingViewModel(
      loadState(),
      readDetectedSteps({ remoteApplications: 0 }),
    );
    expect(dismissedView.dismissed).toBe(true);

    restoreOnboarding();
    const restoredView = getOnboardingViewModel(
      loadState(),
      readDetectedSteps({ remoteApplications: 0 }),
    );
    expect(restoredView.dismissed).toBe(false);
  });

  it("renders SSR markup safely with direct /diagnostico link and Ocultar button", () => {
    vi.stubGlobal("window", undefined);
    const html = renderToStaticMarkup(
      createElement(OnboardingCard, { remoteApplications: 0, hasTargetIndustries: false }),
    );
    expect(html).toContain("Tu camino");
    expect(html).toContain(`href="${ROUTES.diagnostic}"`);
    expect(html).toContain("Ocultar");
    expect(html).not.toContain(`href="${ROUTES.start}"`);
  });
});

type ButtonElementProps = {
  ref?: { current: HTMLButtonElement | null };
  variant?: string;
  onClick?: () => void;
  "aria-label"?: string;
  children?: ReactNode;
};

function findButtons(node: ReactNode, out: Array<ReactElement<ButtonElementProps>> = []) {
  if (Array.isArray(node)) {
    for (const child of node) findButtons(child, out);
    return out;
  }
  if (!isValidElement(node)) return out;
  if (node.type === Button) {
    out.push(node as ReactElement<ButtonElementProps>);
  }
  const props = node.props as Record<string, unknown>;
  for (const [key, value] of Object.entries(props)) {
    if (key === "ref" || key === "onClick") continue;
    if (isValidElement(value) || Array.isArray(value)) {
      findButtons(value as ReactNode, out);
    }
  }
  return out;
}

function collectText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(" ");
  if (!isValidElement(node)) return "";
  const props = node.props as Record<string, unknown>;
  return Object.entries(props)
    .filter(([key]) => key !== "ref" && key !== "onClick")
    .map(([, value]) => collectText(value as ReactNode))
    .join(" ");
}

function mountOnboardingCard(props: OnboardingCardProps) {
  const harness: HookHarness = {
    states: [],
    refs: [],
    effects: [],
    pendingEffects: [],
    subscriptions: [],
    cursor: { state: 0, ref: 0, effect: 0, store: 0 },
  };
  const focusMocks = new Map<string, ReturnType<typeof vi.fn>>();
  let tree: ReactNode = null;

  function render() {
    activeHarness = harness;
    harness.cursor = { state: 0, ref: 0, effect: 0, store: 0 };
    harness.pendingEffects = [];
    try {
      tree = OnboardingCard(props);
    } finally {
      activeHarness = null;
    }

    const buttons = findButtons(tree);
    for (const ref of harness.refs) {
      if (ref.current && typeof (ref.current as HTMLButtonElement).focus === "function") {
        ref.current = null;
      }
    }
    for (const btn of buttons) {
      const label = btn.props["aria-label"] ?? String(btn.props.children ?? "");
      if (!focusMocks.has(label)) {
        focusMocks.set(label, vi.fn());
      }
      if (btn.props.ref) {
        btn.props.ref.current = { focus: focusMocks.get(label)! } as unknown as HTMLButtonElement;
      }
    }

    const effects = harness.pendingEffects.splice(0);
    for (const run of effects) run();
    return tree;
  }

  harness.onStoreChange = () => {
    render();
  };

  render();

  return {
    getTree: () => tree,
    getButtons: () => findButtons(tree),
    getText: () => collectText(tree),
    getFocusMock: (ariaLabel: string) => focusMocks.get(ariaLabel),
    clickButton(ariaLabel: string) {
      const button = findButtons(tree).find((btn) => btn.props["aria-label"] === ariaLabel);
      if (!button?.props.onClick) {
        throw new Error(`Button not found: ${ariaLabel}`);
      }
      button.props.onClick();
      render();
    },
    unmount() {
      for (const sub of harness.subscriptions) sub.unsub?.();
      for (const eff of harness.effects) eff.cleanup?.();
      harness.subscriptions = [];
      harness.effects = [];
    },
  };
}

describe("OnboardingCard compact restore bar and focus handoff", () => {
  let storage: MemoryStorage;
  let fakeWindow: FakeWindow;

  beforeEach(() => {
    storage = new MemoryStorage();
    fakeWindow = new FakeWindow(storage);
    vi.stubGlobal("window", fakeWindow);
    clearAnnouncements();
  });

  afterEach(() => {
    activeHarness = null;
    clearAnnouncements();
    vi.unstubAllGlobals();
  });

  it("renders the compact restore bar when dismissed and restores cleanly with focus handoff", () => {
    const mounted = mountOnboardingCard({ remoteApplications: 0, hasTargetIndustries: false });
    try {
      expect(mounted.getText()).toContain("Tu camino");
      expect(mounted.getButtons().map((b) => b.props["aria-label"])).toEqual(["Ocultar Tu camino"]);

      mounted.clickButton("Ocultar Tu camino");

      expect(loadState().dismissed).toBe(true);
      expect(mounted.getText()).toContain("Tu camino está oculto.");
      const restoreBtn = mounted
        .getButtons()
        .find((b) => b.props["aria-label"] === "Mostrar Tu camino");
      expect(restoreBtn).toBeDefined();
      expect(restoreBtn?.props.variant).toBe("ghost");
      expect(restoreBtn?.props.children).toBe("Mostrar");
      expect(mounted.getFocusMock("Mostrar Tu camino")).toHaveBeenCalledTimes(1);

      mounted.clickButton("Mostrar Tu camino");

      expect(loadState().dismissed).toBeUndefined();
      expect(mounted.getText()).toContain("Tu camino");
      expect(mounted.getButtons().map((b) => b.props["aria-label"])).toEqual(["Ocultar Tu camino"]);
      expect(mounted.getFocusMock("Ocultar Tu camino")).toHaveBeenCalledTimes(1);
    } finally {
      mounted.unmount();
    }
  });

  it("announces dismissal and restoration through LiveRegion", () => {
    const readLivePolite = () => {
      const liveHarness: HookHarness = {
        states: [],
        refs: [],
        effects: [],
        pendingEffects: [],
        subscriptions: [],
        cursor: { state: 0, ref: 0, effect: 0, store: 0 },
      };
      activeHarness = liveHarness;
      try {
        return collectText(LiveRegionHost());
      } finally {
        activeHarness = null;
        for (const sub of liveHarness.subscriptions) sub.unsub?.();
      }
    };

    const mounted = mountOnboardingCard({ remoteApplications: 0, hasTargetIndustries: false });
    try {
      mounted.clickButton("Ocultar Tu camino");
      expect(readLivePolite()).toContain("Tarjeta Tu camino ocultada.");

      mounted.clickButton("Mostrar Tu camino");
      expect(readLivePolite()).toContain("Tarjeta Tu camino restaurada.");
    } finally {
      mounted.unmount();
    }
  });

  it("does not steal focus on initial hydration when already dismissed or on cross-tab storage events", () => {
    dismissOnboarding();
    const mounted = mountOnboardingCard({ remoteApplications: 0, hasTargetIndustries: false });
    try {
      expect(mounted.getText()).toContain("Tu camino está oculto.");
      expect(mounted.getFocusMock("Mostrar Tu camino")).not.toHaveBeenCalled();

      // Simulate another tab restoring the card via storage event.
      storage.removeItem(ONBOARDING_KEY);
      fakeWindow.dispatchEvent(new Event("storage"));

      expect(mounted.getText()).toContain("Tu camino");
      expect(mounted.getFocusMock("Ocultar Tu camino")).not.toHaveBeenCalled();

      // Simulate another tab dismissing the card via storage event.
      storage.setItem(ONBOARDING_KEY, JSON.stringify({ dismissed: true }));
      fakeWindow.dispatchEvent(new Event("storage"));

      expect(mounted.getText()).toContain("Tu camino está oculto.");
      expect(mounted.getFocusMock("Mostrar Tu camino")).not.toHaveBeenCalled();
    } finally {
      mounted.unmount();
    }
  });

  it("keeps the restore button accessible and transfers focus even when localStorage writes fail", () => {
    const failingStorage: Storage = {
      get length() {
        return storage.length;
      },
      clear: () => storage.clear(),
      getItem: (key: string) => storage.getItem(key),
      key: (index: number) => storage.key(index),
      removeItem: () => {
        throw new Error("QuotaExceededError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    vi.stubGlobal("window", new FakeWindow(failingStorage));

    const mounted = mountOnboardingCard({ remoteApplications: 0, hasTargetIndustries: false });
    try {
      mounted.clickButton("Ocultar Tu camino");

      expect(mounted.getText()).toContain("Tu camino está oculto.");
      expect(mounted.getButtons().map((b) => b.props["aria-label"])).toEqual(["Mostrar Tu camino"]);
      expect(mounted.getFocusMock("Mostrar Tu camino")).toHaveBeenCalledTimes(1);

      mounted.clickButton("Mostrar Tu camino");

      expect(mounted.getText()).toContain("Tu camino");
      expect(mounted.getButtons().map((b) => b.props["aria-label"])).toEqual(["Ocultar Tu camino"]);
      expect(mounted.getFocusMock("Ocultar Tu camino")).toHaveBeenCalledTimes(1);
    } finally {
      mounted.unmount();
    }
  });
});
