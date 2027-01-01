"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { elapsedSeconds, milestoneMessage } from "./timer";

/**
 * A pausable stopwatch that survives background throttling: it stores when the running segment
 * began and recomputes from `Date.now()`, so a tab that sleeps does not lose time.
 */
export function useStopwatch() {
  const accumulated = useRef(0);
  const since = useRef<number | null>(null);
  const lastMilestone = useRef(0);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const read = useCallback(
    () => elapsedSeconds(accumulated.current, since.current, Date.now()),
    [],
  );

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const s = read();
      setSeconds(s);
      // One polite message per five minutes; a throttled tab that skips a second still catches up.
      const minute = Math.floor(s / 60);
      const message = milestoneMessage(minute * 60);
      if (message && minute !== lastMilestone.current) {
        lastMilestone.current = minute;
        setAnnouncement(message);
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [running, read]);

  return {
    seconds,
    running,
    announcement,
    read,
    start() {
      accumulated.current = 0;
      since.current = Date.now();
      lastMilestone.current = 0;
      setSeconds(0);
      setAnnouncement("");
      setRunning(true);
    },
    pause() {
      if (since.current !== null) {
        accumulated.current += Date.now() - since.current;
        since.current = null;
      }
      const pausedAt = read();
      setSeconds(pausedAt);
      setRunning(false);
      setAnnouncement("Cronómetro en pausa.");
      return pausedAt;
    },
    resume() {
      since.current = Date.now();
      setRunning(true);
      setAnnouncement("Cronómetro en marcha.");
    },
    /** Restores a recovered session's elapsed seconds in a paused state. */
    restore(initialSeconds: number) {
      const safe = Math.max(0, Math.round(initialSeconds));
      accumulated.current = safe * 1000;
      since.current = null;
      lastMilestone.current = Math.floor(safe / 60);
      setSeconds(safe);
      setRunning(false);
      setAnnouncement("Sesión recuperada. Cronómetro en pausa.");
    },
    /** Freezes the time (end of the session) without announcing anything. */
    stop() {
      if (since.current !== null) {
        accumulated.current += Date.now() - since.current;
        since.current = null;
      }
      setSeconds(read());
      setRunning(false);
    },
    reset() {
      accumulated.current = 0;
      since.current = null;
      lastMilestone.current = 0;
      setSeconds(0);
      setRunning(false);
      setAnnouncement("");
    },
  };
}

export type Stopwatch = ReturnType<typeof useStopwatch>;
