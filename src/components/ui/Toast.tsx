"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FocusEvent as ReactFocusEvent,
} from "react";
import { Icon } from "@/components/icons";
import styles from "./toast.module.css";

type ToastItem = { id: number; message: string; leaving?: boolean };
type ToastTimer = {
  remaining: number;
  startedAt: number | null;
  timeoutId: ReturnType<typeof setTimeout> | null;
};

/** How long a toast stays visible before auto-dismissing (excluding paused hover/focus time). */
const TOAST_MS = 6000;

/** Matches --dur-base in toast.module.css; the exit plays before the toast leaves the store. */
const EXIT_MS = 220;

/**
 * Toasts without a provider: a tiny module-level store. `toast("Enlace copiado")` can be called
 * from any client code; `<Toaster />` (mounted once in the Shell) renders them in a polite
 * live region. They close on their own after 6 s (pausing while hovered or focused) and by hand.
 */
let items: ToastItem[] = [];
let nextId = 1;
let paused = false;
const timers = new Map<number, ToastTimer>();
const listeners = new Set<() => void>();
const NONE: ToastItem[] = [];

function emit() {
  listeners.forEach((l) => l());
}

function clearTimer(id: number) {
  const entry = timers.get(id);
  if (!entry) return;
  if (entry.timeoutId !== null) clearTimeout(entry.timeoutId);
  timers.delete(id);
}

function startTimer(id: number, entry: ToastTimer) {
  if (entry.timeoutId !== null) clearTimeout(entry.timeoutId);
  if (entry.remaining <= 0) {
    timers.delete(id);
    dismissToast(id);
    return;
  }
  entry.startedAt = Date.now();
  entry.timeoutId = setTimeout(() => {
    timers.delete(id);
    dismissToast(id);
  }, entry.remaining);
}

function remove(id: number) {
  clearTimer(id);
  items = items.filter((t) => t.id !== id);
  emit();
}

/** Plays the exit (unless motion is reduced) and then removes the toast. */
export function dismissToast(id: number) {
  clearTimer(id);
  const item = items.find((t) => t.id === id);
  if (!item || item.leaving) return;
  const reduced =
    typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return remove(id);
  items = items.map((t) => (t.id === id ? { ...t, leaving: true } : t));
  emit();
  setTimeout(() => remove(id), EXIT_MS);
}

/** Freezes all active toast auto-dismiss timers, preserving each toast's remaining duration. */
export function pauseToasts() {
  if (paused) return;
  paused = true;
  const now = Date.now();
  for (const entry of timers.values()) {
    if (entry.timeoutId !== null) {
      clearTimeout(entry.timeoutId);
      entry.timeoutId = null;
    }
    if (entry.startedAt !== null) {
      entry.remaining = Math.max(0, entry.remaining - (now - entry.startedAt));
      entry.startedAt = null;
    }
  }
}

/** Resumes all active toast auto-dismiss timers from their remaining duration. */
export function resumeToasts() {
  if (!paused) return;
  paused = false;
  for (const [id, entry] of [...timers.entries()]) {
    startTimer(id, entry);
  }
}

/** Current toast snapshot (exported for unit tests). */
export function getToasts(): readonly ToastItem[] {
  return items;
}

export function toast(message: string) {
  const id = nextId++;
  const evicted = items.slice(0, Math.max(0, items.length - 2));
  for (const old of evicted) clearTimer(old.id);
  items = [...items.slice(-2), { id, message }];
  const entry: ToastTimer = { remaining: TOAST_MS, startedAt: null, timeoutId: null };
  timers.set(id, entry);
  if (!paused) startTimer(id, entry);
  emit();
  return id;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** A field where the reader types: a toast must never cover it (or the keyboard that opens for it). */
const TEXT_FIELD =
  'input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"]), textarea, select, [contenteditable="true"]';

/** How long the region waits after a blur before it returns to the bottom edge. */
const SETTLE_MS = 250;

export function Toaster() {
  const regionRef = useRef<HTMLDivElement>(null);
  const hoveredRef = useRef(false);
  const focusedRef = useRef(false);
  // While a text field has focus the region moves to the top edge (see toast.module.css).
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const sync = () => setTyping(document.activeElement?.matches(TEXT_FIELD) ?? false);
    // Leaving a field by pressing a button blurs it on pointerdown: if the region hopped back to the
    // bottom right then, a toast could land under the pointer and swallow the click. So the return
    // waits until the press is over (or a short settle when there was no press, e.g. Tab).
    let pressing = false;
    let settle = 0;
    const later = () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(sync, SETTLE_MS);
    };
    const onDown = () => (pressing = true);
    const onUp = () => {
      if (!pressing) return;
      pressing = false;
      later();
    };
    // Into a text field: hop to the top at once. Anywhere else counts as leaving the field.
    const onFocusIn = (e: FocusEvent) => {
      if ((e.target as Element | null)?.matches?.(TEXT_FIELD)) {
        window.clearTimeout(settle);
        sync();
      } else if (!pressing) later();
    };
    const onFocusOut = () => {
      if (!pressing) later();
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("pointerup", onUp, true);
    document.addEventListener("pointercancel", onUp, true);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("pointercancel", onUp, true);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      window.clearTimeout(settle);
    };
  }, []);
  const list = useSyncExternalStore(
    subscribe,
    () => items,
    () => NONE,
  );
  // If a focused or hovered toast is manually dismissed and removed from the DOM, onBlur /
  // onMouseLeave may not fire; reconcile pause state against the live DOM.
  useEffect(() => {
    const el = regionRef.current;
    if (list.length === 0) {
      hoveredRef.current = false;
      focusedRef.current = false;
      resumeToasts();
      return;
    }
    if (focusedRef.current && (!el || !el.contains(document.activeElement))) {
      focusedRef.current = false;
    }
    if (hoveredRef.current && (!el || !el.matches?.(":hover"))) {
      hoveredRef.current = false;
    }
    if (!hoveredRef.current && !focusedRef.current) {
      resumeToasts();
    }
  }, [list]);
  useEffect(
    () => () => {
      hoveredRef.current = false;
      focusedRef.current = false;
      resumeToasts();
    },
    [],
  );
  return (
    <div
      ref={regionRef}
      role="region"
      aria-label="Avisos"
      aria-live="polite"
      className={styles.region}
      data-typing={typing || undefined}
      onMouseEnter={() => {
        hoveredRef.current = true;
        pauseToasts();
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
        if (!focusedRef.current) resumeToasts();
      }}
      onFocus={() => {
        focusedRef.current = true;
        pauseToasts();
      }}
      onBlur={(e: ReactFocusEvent<HTMLDivElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          focusedRef.current = false;
          if (!hoveredRef.current) resumeToasts();
        }
      }}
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
            <Icon name="close" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
