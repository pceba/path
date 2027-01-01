/**
 * Tab-scoped draft persistence for interactive industry case simulators.
 * Stored strictly in `sessionStorage` (never `localStorage`) keyed by `industrySlug`
 * so mid-case progress and scratchpad notes survive accidental reloads and disappear
 * automatically when the browser tab closes.
 */

export const SIMULATOR_DRAFT_VERSION = 1;

/** Maximum scratchpad length persisted in the tab draft (matches AI Practice). */
export const SIMULATOR_NOTES_MAX = 8000;

const SIMULATOR_DRAFT_PREFIX = "path.simulator.draft.v1:";

export type SimulatorDraft<TPayload = Record<string, unknown>> = {
  version: number;
  currentStep: number;
  /** Elapsed active seconds on the stopwatch when the draft was saved. */
  seconds: number;
  /** Local scratchpad notes (tab-only). */
  notes: string;
  /** ISO 8601 timestamp of the last save. */
  savedAt: string;
  /** Validated simulator-specific state (answers, selections, checked flags). */
  payload: TPayload;
};

export function simulatorDraftKey(industrySlug: string): string {
  return `${SIMULATOR_DRAFT_PREFIX}${industrySlug}`;
}

export function isDraftRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function readDraftString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

export function readDraftNullableString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

export function readDraftBoolean(v: unknown, fallback = false): boolean {
  return typeof v === "boolean" ? v : fallback;
}

export function readDraftStringArray(v: unknown, maxLen = 50): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const item of v) {
    if (out.length >= maxLen) break;
    if (typeof item === "string") out.push(item);
  }
  return out;
}

export function readDraftBooleanArray(v: unknown, expectedLength: number): boolean[] {
  const out = Array.from({ length: expectedLength }, () => false);
  if (!Array.isArray(v)) return out;
  for (let i = 0; i < expectedLength && i < v.length; i++) {
    out[i] = v[i] === true;
  }
  return out;
}

export function readDraftNumber(v: unknown, fallback: number, min?: number, max?: number): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return fallback;
  let n = v;
  if (min !== undefined && n < min) n = min;
  if (max !== undefined && n > max) n = max;
  return n;
}

/**
 * Parses a stored `sessionStorage` simulator draft string.
 * Returns `null` for missing, corrupted, version-mismatched, or invalid payloads.
 */
export function parseSimulatorDraft<TPayload = Record<string, unknown>>(
  raw: string | null | undefined,
  maxStep: number,
  validatePayload?: (rawPayload: unknown) => TPayload | null,
): SimulatorDraft<TPayload> | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isDraftRecord(data)) return null;

  const { version, currentStep, seconds, notes, savedAt, payload } = data;
  if (version !== SIMULATOR_DRAFT_VERSION) return null;
  if (
    typeof currentStep !== "number" ||
    !Number.isInteger(currentStep) ||
    currentStep < 0 ||
    currentStep > maxStep
  ) {
    return null;
  }

  let validatedPayload: TPayload | null;
  if (validatePayload) {
    validatedPayload = validatePayload(payload);
  } else {
    validatedPayload = isDraftRecord(payload) ? (payload as TPayload) : null;
  }
  if (validatedPayload === null) return null;

  const cleanSeconds =
    typeof seconds === "number" && Number.isFinite(seconds) && seconds >= 0
      ? Math.round(seconds)
      : 0;
  const cleanNotes = typeof notes === "string" ? notes.slice(0, SIMULATOR_NOTES_MAX) : "";
  const cleanSavedAt =
    typeof savedAt === "string" && !Number.isNaN(Date.parse(savedAt)) ? savedAt : "";

  return {
    version: SIMULATOR_DRAFT_VERSION,
    currentStep,
    seconds: cleanSeconds,
    notes: cleanNotes,
    savedAt: cleanSavedAt,
    payload: validatedPayload,
  };
}

export function serializeSimulatorDraft<TPayload>(draft: SimulatorDraft<TPayload>): string {
  const clean: SimulatorDraft<TPayload> = {
    version: SIMULATOR_DRAFT_VERSION,
    currentStep: Math.max(0, Math.floor(draft.currentStep)),
    seconds: Math.max(0, Math.round(draft.seconds)),
    notes: draft.notes.slice(0, SIMULATOR_NOTES_MAX),
    savedAt: draft.savedAt,
    payload: draft.payload,
  };
  return JSON.stringify(clean);
}

/** Reads the simulator draft from `sessionStorage`, degrading cleanly if unavailable. */
export function loadSimulatorDraft<TPayload = Record<string, unknown>>(
  industrySlug: string,
  maxStep: number,
  validatePayload?: (rawPayload: unknown) => TPayload | null,
): SimulatorDraft<TPayload> | null {
  try {
    return parseSimulatorDraft(
      sessionStorage.getItem(simulatorDraftKey(industrySlug)),
      maxStep,
      validatePayload,
    );
  } catch {
    return null;
  }
}

/** Saves the simulator draft to `sessionStorage`. Returns false on storage errors. */
export function saveSimulatorDraft<TPayload>(
  industrySlug: string,
  draft: Omit<SimulatorDraft<TPayload>, "version" | "savedAt"> & { savedAt?: string },
): boolean {
  try {
    const serialized = serializeSimulatorDraft({
      version: SIMULATOR_DRAFT_VERSION,
      currentStep: draft.currentStep,
      seconds: draft.seconds,
      notes: draft.notes,
      savedAt: draft.savedAt ?? new Date().toISOString(),
      payload: draft.payload,
    });
    sessionStorage.setItem(simulatorDraftKey(industrySlug), serialized);
    return true;
  } catch {
    return false;
  }
}

/** Removes the simulator draft for `industrySlug` from `sessionStorage`. */
export function clearSimulatorDraft(industrySlug: string): void {
  try {
    sessionStorage.removeItem(simulatorDraftKey(industrySlug));
  } catch {
    /* Storage blocked or unavailable: nothing to clear. */
  }
}
