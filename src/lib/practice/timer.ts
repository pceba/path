/** Pure helpers for the case timer. The ticking itself lives in `components/practice/SessionClock`. */

/** 0 → "00:00", 125 → "02:05", 3725 → "1:02:05". */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Spoken form for the polite announcement: "5 minutos", "1 minuto". */
export function minutesLabel(minutes: number): string {
  return `${minutes} ${minutes === 1 ? "minuto" : "minutos"}`;
}

/** Announce every this many minutes; one message every second would drown a screen reader. */
export const ANNOUNCE_EVERY_MIN = 5;

/**
 * The message to announce for a given elapsed time, or "" when it is not a milestone. Only exact
 * multiples of `ANNOUNCE_EVERY_MIN` minutes speak.
 */
export function milestoneMessage(totalSeconds: number): string {
  const s = Math.floor(totalSeconds);
  if (s <= 0 || s % (ANNOUNCE_EVERY_MIN * 60) !== 0) return "";
  return `Llevas ${minutesLabel(s / 60)}.`;
}

/** Elapsed seconds from the accumulated paused time plus the running segment, if any. */
export function elapsedSeconds(
  accumulatedMs: number,
  runningSince: number | null,
  now: number,
): number {
  const running = runningSince === null ? 0 : Math.max(0, now - runningSince);
  return Math.floor((accumulatedMs + running) / 1000);
}
