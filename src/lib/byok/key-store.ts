import type { ProviderId } from "./types";

/**
 * Where the user's API key lives: this browser only. `sessionStorage` by default (gone when the
 * tab closes); `localStorage` only if the user ticks "Recordar en este navegador"; or in memory
 * until reload when Web Storage is blocked. Every access is wrapped in try/catch because storage
 * can be blocked. Nothing here ever sends the key anywhere.
 */
const KEY_PREFIX = "path.byok.key.";

export type KeyStorage = "session" | "local" | "memory";

const memoryKeys = new Map<ProviderId, string>();

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

export function loadKey(provider: ProviderId): { key: string; storage: KeyStorage } | null {
  const name = KEY_PREFIX + provider;
  const session = safe(() => sessionStorage.getItem(name), null);
  if (session) return { key: session, storage: "session" };
  const local = safe(() => localStorage.getItem(name), null);
  if (local) return { key: local, storage: "local" };
  const memory = memoryKeys.get(provider);
  if (memory) return { key: memory, storage: "memory" };
  return null;
}

/** Saves the key in exactly one place: the other storage is cleared, so "remember" is honest. */
export function saveKey(provider: ProviderId, key: string, remember: boolean): boolean {
  const name = KEY_PREFIX + provider;
  const saved = safe(() => {
    if (remember) {
      localStorage.setItem(name, key);
    } else {
      sessionStorage.setItem(name, key);
    }
    return true;
  }, false);

  if (saved) {
    memoryKeys.delete(provider);
    safe(() => {
      if (remember) {
        sessionStorage.removeItem(name);
      } else {
        localStorage.removeItem(name);
      }
    }, undefined);
    return true;
  }

  memoryKeys.set(provider, key);
  return false;
}

export function clearKey(provider: ProviderId) {
  const name = KEY_PREFIX + provider;
  memoryKeys.delete(provider);
  safe(() => sessionStorage.removeItem(name), undefined);
  safe(() => localStorage.removeItem(name), undefined);
}

/** `AIza••••1a2b`: enough to recognise the key, never enough to use it. */
export function maskKey(key: string): string {
  if (key.length <= 8) return "••••";
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}
