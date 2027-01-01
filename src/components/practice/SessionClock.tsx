"use client";

import { formatClock } from "@/lib/practice/timer";
import { useStopwatch, type Stopwatch } from "@/lib/practice/use-stopwatch";
import { Button } from "@/components/ui/Button";
import styles from "./practice.module.css";

export { useStopwatch };

/**
 * The visible timer of a case. The ticking figure is not a live region (it would be read every
 * second); a separate polite status announces pause, resume and every five minutes.
 */
export function SessionClock({
  clock,
  onPause,
}: {
  clock: Stopwatch;
  onPause?: (seconds: number) => void;
}) {
  return (
    <div className={styles.clock}>
      <span role="timer" aria-label="Tiempo de práctica" className={styles.clockTime}>
        {formatClock(clock.seconds)}
      </span>
      <Button
        variant="ghost"
        onClick={() => {
          if (clock.running) {
            const pausedAt = clock.pause();
            onPause?.(pausedAt);
          } else {
            clock.resume();
          }
        }}
      >
        {clock.running ? "Pausar cronómetro" : "Reanudar cronómetro"}
      </Button>
      <span className="sr-only" role="status">
        {clock.announcement}
      </span>
    </div>
  );
}
