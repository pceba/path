"use client";

import { useCallback, useSyncExternalStore } from "react";

export type AnnouncementTone = "polite" | "assertive";

type LiveState = Record<AnnouncementTone, string>;

const EMPTY: LiveState = { polite: "", assertive: "" };

/**
 * Shared live-region store without a React provider (mirrors `Toast.tsx`).
 * `<LiveRegionHost />` stays mounted in `Shell` so screen readers always observe mutations
 * in pre-existing polite (`role="status"`) and assertive (`role="alert"`) containers.
 */
let state: LiveState = EMPTY;
const listeners = new Set<() => void>();
const pendingFrames: Record<AnnouncementTone, number | null> = {
  polite: null,
  assertive: null,
};

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getSnapshot(): LiveState {
  return state;
}

function getServerSnapshot(): LiveState {
  return EMPTY;
}

function cancelPending(tone: AnnouncementTone) {
  const id = pendingFrames[tone];
  if (id !== null && typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(id);
  }
  pendingFrames[tone] = null;
}

/**
 * Announces a status or alert message through the shared persistent live region.
 * Identical repeated messages are cleared and re-applied on the next animation frame
 * so assistive technologies still detect the DOM mutation and speak the message again.
 */
export function announce(rawMessage: string, tone: AnnouncementTone = "polite") {
  const message = rawMessage.replace(/\s+/g, " ").trim();
  if (!message) return;

  cancelPending(tone);

  if (state[tone] === message) {
    state = { ...state, [tone]: "" };
    emit();
    if (typeof requestAnimationFrame === "function") {
      pendingFrames[tone] = requestAnimationFrame(() => {
        pendingFrames[tone] = null;
        state = { ...state, [tone]: message };
        emit();
      });
      return;
    }
  }

  state = { ...state, [tone]: message };
  emit();
}

/** Clears both live-region channels and cancels pending frames (primarily for tests). */
export function clearAnnouncements() {
  cancelPending("polite");
  cancelPending("assertive");
  if (state.polite === "" && state.assertive === "") return;
  state = EMPTY;
  emit();
}

/** Memoized hook wrapper around `announce`. */
export function useAnnounce() {
  return useCallback((message: string, tone: AnnouncementTone = "polite") => {
    announce(message, tone);
  }, []);
}

/**
 * Persistent visually hidden live regions mounted once in `Shell`.
 * Keeps empty `role="status"` (ARIA22) and `role="alert"` (ARIA19) containers in the DOM
 * from initial render so dynamically triggered messages announce reliably without moving focus.
 */
export function LiveRegionHost() {
  const live = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return (
    <>
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        data-live-region="polite"
      >
        {live.polite}
      </div>
      <div
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
        data-live-region="assertive"
      >
        {live.assertive}
      </div>
    </>
  );
}
