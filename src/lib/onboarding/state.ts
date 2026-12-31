export const ONBOARDING_KEY = "path.onboarding.v1";
export const ONBOARDING_EVENT = "path:onboarding-change";

export const STEP_IDS = ["diagnostico", "guia", "encaje", "candidatura"] as const;
export type StepId = (typeof STEP_IDS)[number];

/**
 * Browser-local onboarding flags: boolean step completion and optional card dismissal.
 * Never stores diagnostic answers, CV text, or personal data.
 */
export type OnboardingState = Partial<Record<StepId, true>> & {
  dismissed?: true;
};

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function sanitizeState(value: unknown): OnboardingState {
  const out: OnboardingState = {};
  if (typeof value !== "object" || value === null || Array.isArray(value)) return out;
  const record = value as Record<string, unknown>;
  for (const id of STEP_IDS) if (record[id] === true) out[id] = true;
  if (record.dismissed === true) out.dismissed = true;
  return out;
}

export function loadState(): OnboardingState {
  const storage = getStorage();
  if (!storage) return {};
  try {
    const raw = storage.getItem(ONBOARDING_KEY);
    return raw ? sanitizeState(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

function writeState(state: OnboardingState): void {
  const storage = getStorage();
  if (!storage) return;
  const clean = sanitizeState(state);
  try {
    if (Object.keys(clean).length === 0) {
      storage.removeItem(ONBOARDING_KEY);
    } else {
      storage.setItem(ONBOARDING_KEY, JSON.stringify(clean));
    }
  } catch {
    // Private browsing or quota exceeded: degrade silently.
  }
}

function notifyOnboardingChange(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(ONBOARDING_EVENT));
  } catch {
    // Ignore environments without CustomEvent support.
  }
}

/** Records a boolean completion flag for a step in `path.onboarding.v1`. No-op if already set. */
export function markStepDone(step: StepId): OnboardingState {
  const current = loadState();
  if (current[step] === true) return current;
  const next: OnboardingState = { ...current, [step]: true };
  writeState(next);
  notifyOnboardingChange();
  return next;
}

/** Marks the onboarding card as dismissed in this browser. No-op if already dismissed. */
export function dismissOnboarding(): OnboardingState {
  const current = loadState();
  if (current.dismissed === true) return current;
  const next: OnboardingState = { ...current, dismissed: true };
  writeState(next);
  notifyOnboardingChange();
  return next;
}

/** Clears the local dismissal flag so the onboarding card is shown again. */
export function restoreOnboarding(): OnboardingState {
  const current = loadState();
  if (current.dismissed !== true) return current;
  const next: OnboardingState = { ...current };
  delete next.dismissed;
  writeState(next);
  notifyOnboardingChange();
  return next;
}

/** Subscribes to same-tab onboarding changes and cross-tab `storage` updates. Safe on SSR. */
export function subscribeOnboarding(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onCustom = () => listener();
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === ONBOARDING_KEY) {
      listener();
    }
  };
  window.addEventListener(ONBOARDING_EVENT, onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(ONBOARDING_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
}

/** A step is done if stored in `path.onboarding.v1` or existing local/account state proves it. */
export function doneSteps(state: OnboardingState, detected: OnboardingState): Set<StepId> {
  return new Set(STEP_IDS.filter((id) => state[id] || detected[id]));
}

/** First step not done, or null when the path is finished. */
export function currentStep(done: Set<StepId>): StepId | null {
  return STEP_IDS.find((id) => !done.has(id)) ?? null;
}
