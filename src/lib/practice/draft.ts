import { PROVIDER_IDS } from "../byok/providers";
import type { ChatMessage, ProviderId } from "../byok/types";
import { MODE_META, START_MESSAGE, type ModeId } from "./mode-meta";

/**
 * Tab-scoped draft of an in-progress practice session, kept in `sessionStorage` only so an
 * accidental browser reload does not wipe the interview. Never stores API keys and disappears
 * automatically when the browser tab closes.
 */
export const DRAFT_KEY = "path.practice.draft.v1";

/** Maximum scratchpad length persisted in the tab draft. */
export const DRAFT_NOTES_MAX = 8000;

/** Maximum number of messages persisted in a single tab draft. */
export const DRAFT_MESSAGES_MAX = 200;

export type SessionDraft = {
  mode: ModeId;
  provider?: ProviderId;
  messages: ChatMessage[];
  /** Elapsed active seconds on the stopwatch when the draft was saved. */
  seconds: number;
  /** Local scratchpad notes (never sent to the AI or saved to localStorage). */
  notes: string;
  /** ISO 8601 timestamp of the last save. */
  savedAt: string;
};

const MODE_IDS = new Set<string>(MODE_META.map((m) => m.id));
const VALID_PROVIDER_IDS = new Set<string>(PROVIDER_IDS);

function parseProvider(raw: unknown): ProviderId | undefined {
  return typeof raw === "string" && VALID_PROVIDER_IDS.has(raw) ? (raw as ProviderId) : undefined;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function parseMessages(raw: unknown): ChatMessage[] {
  if (!Array.isArray(raw)) return [];
  const out: ChatMessage[] = [];
  for (const item of raw) {
    if (out.length >= DRAFT_MESSAGES_MAX) break;
    if (!isObject(item)) continue;
    const { role, content } = item;
    if (role !== "user" && role !== "assistant") continue;
    if (typeof content !== "string" || !content.trim()) continue;
    out.push({ role, content });
  }
  return out;
}

/** Returns true when the transcript contains at least one visible turn (beyond START_MESSAGE). */
export function hasVisibleMessages(messages: readonly ChatMessage[]): boolean {
  return messages.some((m) => m.content !== START_MESSAGE && m.content.trim().length > 0);
}

/** Counts candidate answers in a message list (excluding the hidden START_MESSAGE). */
export function countUserTurns(messages: readonly ChatMessage[]): number {
  return messages.filter((m) => m.role === "user" && m.content !== START_MESSAGE).length;
}

/**
 * Returns true when the session has candidate progress worth recovering (at least one user turn
 * or non-empty scratchpad notes) alongside a visible message. Avoids writing to `sessionStorage`
 * on the initial AI greeting before the candidate has engaged.
 */
export function hasDraftProgress(messages: readonly ChatMessage[], notes: string): boolean {
  return hasVisibleMessages(messages) && (countUserTurns(messages) >= 1 || notes.trim().length > 0);
}

/** Parses a stored `sessionStorage` draft string. Returns null for invalid or empty drafts. */
export function parseDraft(raw: string | null | undefined): SessionDraft | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isObject(data)) return null;
  const { mode, provider, messages, seconds, notes, savedAt } = data;
  if (typeof mode !== "string" || !MODE_IDS.has(mode)) return null;
  const cleanProvider = parseProvider(provider);
  const cleanMessages = parseMessages(messages);
  const cleanNotes = typeof notes === "string" ? notes.slice(0, DRAFT_NOTES_MAX) : "";
  if (!hasDraftProgress(cleanMessages, cleanNotes)) return null;
  const cleanSeconds =
    typeof seconds === "number" && Number.isFinite(seconds) && seconds >= 0
      ? Math.round(seconds)
      : 0;
  const cleanSavedAt =
    typeof savedAt === "string" && !Number.isNaN(Date.parse(savedAt)) ? savedAt : "";
  return {
    mode: mode as ModeId,
    ...(cleanProvider ? { provider: cleanProvider } : {}),
    messages: cleanMessages,
    seconds: cleanSeconds,
    notes: cleanNotes,
    savedAt: cleanSavedAt,
  };
}

export function serializeDraft(draft: SessionDraft): string {
  const cleanProvider = parseProvider(draft.provider);
  const clean: SessionDraft = {
    mode: draft.mode,
    ...(cleanProvider ? { provider: cleanProvider } : {}),
    messages: draft.messages.slice(-DRAFT_MESSAGES_MAX),
    seconds: Math.max(0, Math.round(draft.seconds)),
    notes: draft.notes.slice(0, DRAFT_NOTES_MAX),
    savedAt: draft.savedAt,
  };
  return JSON.stringify(clean);
}

/** Reads the active tab draft from `sessionStorage`, degrading cleanly if storage is unavailable. */
export function loadDraft(): SessionDraft | null {
  try {
    return parseDraft(sessionStorage.getItem(DRAFT_KEY));
  } catch {
    return null;
  }
}

/** Saves the active tab draft to `sessionStorage`. Returns false on invalid input or storage error. */
export function saveDraft(draft: Omit<SessionDraft, "savedAt"> & { savedAt?: string }): boolean {
  if (!hasDraftProgress(draft.messages, draft.notes)) return false;
  try {
    const cleanProvider = parseProvider(draft.provider);
    const payload = serializeDraft({
      mode: draft.mode,
      ...(cleanProvider ? { provider: cleanProvider } : {}),
      messages: draft.messages,
      seconds: draft.seconds,
      notes: draft.notes,
      savedAt: draft.savedAt ?? new Date().toISOString(),
    });
    sessionStorage.setItem(DRAFT_KEY, payload);
    return true;
  } catch {
    return false;
  }
}

/** Removes any active tab draft from `sessionStorage`. */
export function clearDraft(): void {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    /* Storage blocked or unavailable: nothing to clear. */
  }
}
