"use client";

import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";
import styles from "./toast.module.css";

type ToastItem = { id: number; message: string; leaving?: boolean };

/** Matches --dur-base in toast.module.css; the exit plays before the toast leaves the store. */
const EXIT_MS = 220;

/**
 * Toasts without a provider: a tiny module-level store. `toast("Enlace copiado")` can be called
 * from any client code; `<Toaster />` (mounted once in the Shell) renders them in a polite
 * live region. They close on their own after 6 s and by hand.
 */
let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const NONE: ToastItem[] = [];

function emit() {
  listeners.forEach((l) => l());
}

function remove(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

/** Plays the exit (unless motion is reduced) and then removes the toast. */
export function dismissToast(id: number) {
  const item = items.find((t) => t.id === id);
  if (!item || item.leaving) return;
  const reduced =
    typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return remove(id);
  items = items.map((t) => (t.id === id ? { ...t, leaving: true } : t));
  emit();
  setTimeout(() => remove(id), EXIT_MS);
}

export function toast(message: string) {
  const id = nextId++;
  items = [...items.slice(-2), { id, message }];
  emit();
  setTimeout(() => dismissToast(id), 6000);
  return id;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** A field where the reader types: a toast must never cover it (or the keyboard that opens for it). */
const TEXT_FIELD =
  'input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"]), textarea, select, [contenteditable="true"]';

export function Toaster() {
  // While a text field has focus the region moves to the top edge (see toast.module.css).
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const sync = () => setTyping(document.activeElement?.matches(TEXT_FIELD) ?? false);
    document.addEventListener("focusin", sync);
    document.addEventListener("focusout", sync);
    return () => {
      document.removeEventListener("focusin", sync);
      document.removeEventListener("focusout", sync);
    };
  }, []);
  const list = useSyncExternalStore(
    subscribe,
    () => items,
    () => NONE,
  );
  return (
    <div
      role="region"
      aria-label="Avisos"
      aria-live="polite"
      className={styles.region}
      data-typing={typing || undefined}
    >
      {list.map((t, i) => (
        <div
          key={t.id}
          className={styles.toast}
          data-leaving={t.leaving || undefined}
          style={{ "--depth": list.length - 1 - i } as CSSProperties}
        >
          <span>{t.message}</span>
          <button
            type="button"
            className={styles.close}
            aria-label="Cerrar aviso"
            onClick={() => dismissToast(t.id)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );
}
