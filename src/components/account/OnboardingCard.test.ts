import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EMPTY_PROFILE, saveProfile } from "@/components/match/profile-store";
import { ROUTES } from "@/components/ui/site-data";
import { markChapterRead } from "@/lib/guide/progress";
import {
  dismissOnboarding,
  loadState,
  markStepDone,
  restoreOnboarding,
} from "@/lib/onboarding/state";
import { saveLocal } from "@/lib/tracker/store";
import { EMPTY_DRAFT } from "@/lib/tracker/types";
import {
  getOnboardingViewModel,
  OnboardingCard,
  readDetectedSteps,
  STEP_LINKS,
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
