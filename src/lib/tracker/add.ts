import { hasSessionCookie } from "@/components/ui/session-state";
import { addPostingApplication, type PostingResult } from "./actions";
import { loadLocal, saveLocal } from "./store";
import { LIMITS, type Application } from "./types";

const STORAGE_BLOCKED =
  "No la hemos añadido: tu navegador no deja guardar datos. Prueba en una ventana normal, no privada.";
const REMOTE_ERROR = "No hemos podido guardarla en tu cuenta. Inténtalo de nuevo.";

export type AddToTrackerResult =
  | { status: "added"; storage: "remote" | "local" }
  | { status: "exists"; storage: "remote" | "local" }
  | { status: "error"; message: string };

export interface AddToTrackerOptions {
  /** Whether the visitor is signed in. When omitted, inferred from the browser session cookie. */
  signedIn?: boolean;
  /** Returns true when an existing browser-local entry already represents the same opportunity. */
  isLocalDuplicate: (existing: Application) => boolean;
}

/** Keeps only valid https:// URLs within the database length limit; anything else becomes null. */
export function safeTrackerUrl(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed || trimmed.length > LIMITS.url) return null;
  if (!/^https:\/\//i.test(trimmed) || !URL.canParse(trimmed)) return null;
  return trimmed;
}

function saveLocally(
  app: Application,
  isLocalDuplicate: (existing: Application) => boolean,
): AddToTrackerResult {
  const items = loadLocal();
  if (items.some(isLocalDuplicate)) {
    return { status: "exists", storage: "local" };
  }
  return saveLocal([app, ...items])
    ? { status: "added", storage: "local" }
    : { status: "error", message: STORAGE_BLOCKED };
}

/**
 * Shared client persistence helper for «Añadir a candidaturas».
 * Signed in (via explicit prop or session cookie): writes to Supabase via `addPostingApplication`.
 * Signed out, or if the session expired (`signedOut: true`): falls back to browser `localStorage`.
 */
export async function addApplicationToTracker(
  app: Application,
  { signedIn, isLocalDuplicate }: AddToTrackerOptions,
): Promise<AddToTrackerResult> {
  const useRemote =
    signedIn ?? (typeof document !== "undefined" && hasSessionCookie(document.cookie));

  if (!useRemote) {
    return saveLocally(app, isLocalDuplicate);
  }

  let result: PostingResult;
  try {
    result = await addPostingApplication(app);
  } catch {
    return { status: "error", message: REMOTE_ERROR };
  }

  if (result.signedOut) {
    return saveLocally(app, isLocalDuplicate);
  }
  if (result.error) {
    return { status: "error", message: result.error };
  }
  if (result.duplicate) {
    return { status: "exists", storage: "remote" };
  }
  return { status: "added", storage: "remote" };
}
