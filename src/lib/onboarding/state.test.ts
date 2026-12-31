import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  currentStep,
  dismissOnboarding,
  doneSteps,
  loadState,
  markStepDone,
  ONBOARDING_EVENT,
  ONBOARDING_KEY,
  restoreOnboarding,
  sanitizeState,
  subscribeOnboarding,
} from "./state";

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

describe("onboarding state", () => {
  it("drops unknown keys and non-true values", () => {
    expect(sanitizeState({ diagnostico: true, guia: "yes", x: true })).toEqual({
      diagnostico: true,
    });
    expect(sanitizeState(null)).toEqual({});
    expect(sanitizeState("a")).toEqual({});
    expect(sanitizeState([])).toEqual({});
  });

  it("keeps boolean dismissed flag and strips quiz answers or extra payloads", () => {
    expect(
      sanitizeState({
        diagnostico: true,
        dismissed: true,
        answers: [0, 1, 2],
        cvText: "secret",
      }),
    ).toEqual({
      diagnostico: true,
      dismissed: true,
    });
    expect(sanitizeState({ dismissed: false })).toEqual({});
    expect(sanitizeState({ dismissed: "yes" })).toEqual({});
  });

  it("merges ticked and detected steps and finds the current one", () => {
    const done = doneSteps({ diagnostico: true }, { candidatura: true });
    expect([...done]).toEqual(["diagnostico", "candidatura"]);
    expect(currentStep(done)).toBe("guia");
    expect(
      currentStep(
        doneSteps({ diagnostico: true, guia: true, encaje: true }, { candidatura: true }),
      ),
    ).toBeNull();
  });

  describe("browser storage writers and events", () => {
    let storage: MemoryStorage;
    let win: FakeWindow;

    beforeEach(() => {
      storage = new MemoryStorage();
      win = new FakeWindow(storage);
      vi.stubGlobal("window", win);
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("records completed steps under path.onboarding.v1 and dispatches change events once", () => {
      const onChange = vi.fn();
      win.addEventListener(ONBOARDING_EVENT, onChange);

      expect(markStepDone("diagnostico")).toEqual({ diagnostico: true });
      expect(markStepDone("diagnostico")).toEqual({ diagnostico: true });
      expect(markStepDone("guia")).toEqual({ diagnostico: true, guia: true });

      expect(loadState()).toEqual({ diagnostico: true, guia: true });
      expect(JSON.parse(storage.getItem(ONBOARDING_KEY) ?? "{}")).toEqual({
        diagnostico: true,
        guia: true,
      });
      expect(onChange).toHaveBeenCalledTimes(2);
    });

    it("persists dismissal and restores cleanly", () => {
      const onChange = vi.fn();
      win.addEventListener(ONBOARDING_EVENT, onChange);

      expect(dismissOnboarding()).toEqual({ dismissed: true });
      expect(dismissOnboarding()).toEqual({ dismissed: true });
      expect(loadState()).toEqual({ dismissed: true });
      expect(onChange).toHaveBeenCalledTimes(1);

      expect(restoreOnboarding()).toEqual({});
      expect(restoreOnboarding()).toEqual({});
      expect(storage.getItem(ONBOARDING_KEY)).toBeNull();
      expect(onChange).toHaveBeenCalledTimes(2);
    });

    it("preserves completed steps when dismissing and restoring", () => {
      markStepDone("diagnostico");
      dismissOnboarding();
      expect(loadState()).toEqual({ diagnostico: true, dismissed: true });

      restoreOnboarding();
      expect(loadState()).toEqual({ diagnostico: true });
    });

    it("notifies subscribers on custom event and matching storage events", () => {
      const listener = vi.fn();
      const unsubscribe = subscribeOnboarding(listener);

      markStepDone("diagnostico");
      expect(listener).toHaveBeenCalledTimes(1);

      win.dispatchEvent(Object.assign(new Event("storage"), { key: "other-key" }));
      expect(listener).toHaveBeenCalledTimes(1);

      win.dispatchEvent(Object.assign(new Event("storage"), { key: ONBOARDING_KEY }));
      expect(listener).toHaveBeenCalledTimes(2);

      win.dispatchEvent(Object.assign(new Event("storage"), { key: null }));
      expect(listener).toHaveBeenCalledTimes(3);

      unsubscribe();
      dismissOnboarding();
      expect(listener).toHaveBeenCalledTimes(3);
    });

    it("returns empty state on corrupted JSON and degrades safely when storage throws", () => {
      storage.setItem(ONBOARDING_KEY, "{broken json");
      expect(loadState()).toEqual({});

      const throwingStorage: Storage = {
        length: 0,
        clear: () => {
          throw new Error("blocked");
        },
        getItem: () => {
          throw new Error("blocked");
        },
        key: () => null,
        removeItem: () => {
          throw new Error("blocked");
        },
        setItem: () => {
          throw new Error("quota");
        },
      };
      vi.stubGlobal("window", new FakeWindow(throwingStorage));

      expect(loadState()).toEqual({});
      expect(() => markStepDone("diagnostico")).not.toThrow();
      expect(() => dismissOnboarding()).not.toThrow();
      expect(() => restoreOnboarding()).not.toThrow();
    });

    it("is safe on SSR when window is undefined", () => {
      vi.stubGlobal("window", undefined);

      expect(loadState()).toEqual({});
      expect(markStepDone("diagnostico")).toEqual({ diagnostico: true });
      expect(dismissOnboarding()).toEqual({ dismissed: true });
      expect(restoreOnboarding()).toEqual({});
      const unsubscribe = subscribeOnboarding(() => {});
      expect(() => unsubscribe()).not.toThrow();
    });
  });
});
