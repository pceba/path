"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { loadProfile } from "@/components/match/profile-store";
import { SAVED_KEY } from "@/components/library/saved";
import type { Programme } from "@/lib/calendar/types";
import { doneSteps, loadState, type OnboardingState } from "@/lib/onboarding/state";
import { localDate } from "@/lib/tracker/derive";
import { loadLocal } from "@/lib/tracker/store";
import { allDone, buildWeek, nextAction } from "@/lib/week/build";
import { weekStart } from "@/lib/week/dates";
import { loadWeekState, saveWeekState, toggleDone, type WeekState } from "@/lib/week/state";
import type { WeekAction, WeekApplication, WeekProfile } from "@/lib/week/types";

interface Snapshot {
  today: string;
  apps: WeekApplication[];
  profile: WeekProfile | null;
  onboarding: OnboardingState;
  hasSaved: boolean;
  week: WeekState;
}

const listeners = new Set<() => void>();
/** Ticks kept in memory when the browser refuses to store them (they last until the tab closes). */
let memory: WeekState | null = null;

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function hasSavedItems(): boolean {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(SAVED_KEY) ?? "[]");
    return Array.isArray(parsed) && parsed.length > 0;
  } catch {
    return false;
  }
}

/** One string for every browser-only input, so React compares it by value. */
function getSnapshot(): string {
  const today = localDate();
  const profile = loadProfile();
  const stored = loadWeekState(weekStart(today));
  const snap: Snapshot = {
    today,
    apps: loadLocal(),
    profile: profile ? { industries: profile.industries, skills: profile.skills } : null,
    onboarding: loadState(),
    hasSaved: hasSavedItems(),
    week: memory && memory.week === stored.week ? memory : stored,
  };
  return JSON.stringify(snap);
}

export interface WeekView {
  /** False on the server and on the first client render: nothing is known yet. */
  ready: boolean;
  /** Anything of the visitor's own exists in this browser (or they are signed in with rows). */
  hasData: boolean;
  actions: WeekAction[];
  done: ReadonlySet<string>;
  next: WeekAction | null;
  finished: boolean;
  toggle: (id: string) => void;
}

const NOT_READY: WeekView = {
  ready: false,
  hasData: false,
  actions: [],
  done: new Set(),
  next: null,
  finished: false,
  toggle: () => {},
};

/**
 * The week for this visitor: browser data (tracker, profile, onboarding, ticks) or, when signed
 * in, the rows the server already read. Computed on the client because "today" is the visitor's
 * local day.
 */
export function useWeek({
  programmes,
  remote = null,
}: {
  programmes: readonly Programme[];
  /** Signed-in rows (RLS-scoped, read on the server); replace the browser tracker when given. */
  remote?: readonly WeekApplication[] | null;
}): WeekView {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => "");

  const toggle = useCallback((id: string) => {
    const week = weekStart(localDate());
    const current = memory && memory.week === week ? memory : loadWeekState(week);
    const next = toggleDone(current, id);
    memory = saveWeekState(next) ? null : next;
    listeners.forEach((cb) => cb());
  }, []);

  return useMemo(() => {
    if (!snapshot) return NOT_READY;
    const s = JSON.parse(snapshot) as Snapshot;
    const apps = remote ?? s.apps;
    const detected: OnboardingState = {};
    if (s.profile) detected.encaje = true;
    if (apps.length > 0) detected.candidatura = true;
    const steps = doneSteps(s.onboarding, detected);
    const actions = buildWeek(
      {
        applications: apps,
        programmes,
        onboardingDone: [...steps],
        profile: s.profile,
      },
      s.today,
    );
    const done = new Set(s.week.done);
    return {
      ready: true,
      hasData:
        apps.length > 0 ||
        s.profile !== null ||
        s.hasSaved ||
        Object.keys(s.onboarding).length > 0 ||
        s.week.done.length > 0,
      actions,
      done,
      next: nextAction(actions, done),
      finished: allDone(actions, done),
      toggle,
    };
  }, [snapshot, remote, programmes, toggle]);
}
