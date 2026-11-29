/**
 * Up to three named profiles ("Consultoría", "Datos") kept in this browser. The *active* profile
 * is always the one in `carrera-web.profile.v1` (its shape never changes, other pages read it);
 * this book only remembers the other slots so the person can switch between them.
 *
 * Everything here is a pure function over a plain value; storage access is the two small
 * wrappers at the bottom, always inside try/catch.
 */
import type { Profile } from "@/lib/generated/Profile";
import { EMPTY_PROFILE, sanitizeProfile } from "@/components/match/profile-store";

export const PROFILES_KEY = "path.encaje.profiles.v1";
export const MAX_PROFILES = 3;
export const MAX_NAME = 30;

export type NamedProfile = { id: string; name: string; profile: Profile };
export type ProfileBook = { activeId: string; profiles: NamedProfile[] };

const IDS = ["p1", "p2", "p3"] as const;

/** Trim, collapse spaces and control characters, cap the length. Empty -> "". */
export function cleanName(raw: string): string {
  // eslint-disable-next-line no-control-regex
  return raw
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_NAME);
}

/** A book with one slot holding `profile`. */
export function newBook(profile: Profile = EMPTY_PROFILE): ProfileBook {
  return { activeId: IDS[0], profiles: [{ id: IDS[0], name: "Perfil 1", profile }] };
}

/**
 * Validate whatever came out of storage. Unknown shapes, duplicates, bad ids or names are dropped
 * or repaired; the result always has 1 to 3 slots and an `activeId` that exists.
 */
export function parseBook(raw: unknown): ProfileBook {
  if (typeof raw !== "object" || raw === null) return newBook();
  const v = raw as Record<string, unknown>;
  const list = Array.isArray(v["profiles"]) ? (v["profiles"] as unknown[]) : [];
  const profiles: NamedProfile[] = [];
  for (const item of list) {
    if (typeof item !== "object" || item === null) continue;
    const slot = item as Record<string, unknown>;
    const id = IDS.find((i) => i === slot["id"]);
    if (!id || profiles.some((p) => p.id === id)) continue;
    const name = typeof slot["name"] === "string" ? cleanName(slot["name"]) : "";
    profiles.push({
      id,
      name: name || `Perfil ${profiles.length + 1}`,
      profile: sanitizeProfile(slot["profile"]),
    });
    if (profiles.length === MAX_PROFILES) break;
  }
  const first = profiles[0];
  if (!first) return newBook();
  const activeId = profiles.some((p) => p.id === v["activeId"])
    ? (v["activeId"] as string)
    : first.id;
  return { activeId, profiles };
}

export function activeSlot(book: ProfileBook): NamedProfile {
  return (
    book.profiles.find((p) => p.id === book.activeId) ?? book.profiles[0] ?? newBook().profiles[0]!
  );
}

/** The working profile changed: remember it in the active slot. */
export function updateActive(book: ProfileBook, profile: Profile): ProfileBook {
  return {
    ...book,
    profiles: book.profiles.map((p) => (p.id === book.activeId ? { ...p, profile } : p)),
  };
}

/** Make `id` the active slot. Unknown id -> the same book. */
export function switchTo(book: ProfileBook, id: string): ProfileBook {
  return book.profiles.some((p) => p.id === id) ? { ...book, activeId: id } : book;
}

/** A name that no other slot uses: "Perfil 2", "Perfil 2 (2)"... */
export function uniqueName(book: ProfileBook, wanted: string, ignoreId?: string): string {
  const base = cleanName(wanted) || "Perfil";
  const taken = new Set(
    book.profiles.filter((p) => p.id !== ignoreId).map((p) => p.name.toLowerCase()),
  );
  if (!taken.has(base.toLowerCase())) return base;
  for (let n = 2; n < 10; n++) {
    const candidate = `${base.slice(0, MAX_NAME - 4)} (${n})`;
    if (!taken.has(candidate.toLowerCase())) return candidate;
  }
  return base;
}

/**
 * Add a slot holding a copy of `profile` and make it active. At the limit, returns `null` so the
 * caller can say why nothing happened.
 */
export function addProfile(book: ProfileBook, name: string, profile: Profile): ProfileBook | null {
  if (book.profiles.length >= MAX_PROFILES) return null;
  const id = IDS.find((i) => !book.profiles.some((p) => p.id === i));
  if (!id) return null;
  const label = uniqueName(book, name || `Perfil ${book.profiles.length + 1}`);
  return { activeId: id, profiles: [...book.profiles, { id, name: label, profile }] };
}

export function renameProfile(book: ProfileBook, id: string, name: string): ProfileBook {
  const clean = cleanName(name);
  if (!clean) return book;
  const label = uniqueName(book, clean, id);
  return { ...book, profiles: book.profiles.map((p) => (p.id === id ? { ...p, name: label } : p)) };
}

/** Remove a slot. The last one cannot be removed; removing the active one activates the first. */
export function removeProfile(book: ProfileBook, id: string): ProfileBook {
  if (book.profiles.length <= 1 || !book.profiles.some((p) => p.id === id)) return book;
  const profiles = book.profiles.filter((p) => p.id !== id);
  const first = profiles[0];
  if (!first) return book;
  return { activeId: book.activeId === id ? first.id : book.activeId, profiles };
}

export function loadBook(): ProfileBook | null {
  try {
    const raw = window.localStorage.getItem(PROFILES_KEY);
    return raw ? parseBook(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveBook(book: ProfileBook): void {
  try {
    window.localStorage.setItem(PROFILES_KEY, JSON.stringify({ version: 1, ...book }));
  } catch {
    /* storage unavailable: the extra profiles just won't survive a reload */
  }
}

export function clearBook(): void {
  try {
    window.localStorage.removeItem(PROFILES_KEY);
  } catch {
    /* nothing to clear */
  }
}
