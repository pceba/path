"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "@/components/icons";
import type { IndustrySlug } from "../../../content/catalog";
import {
  getDoneExercisesSnapshot,
  splitDoneExercisesSnapshot,
  subscribeExerciseDone,
} from "@/lib/exercises/done-store";
import styles from "./hub-exercise-status.module.css";

const SERVER_SNAPSHOT = "";

/**
 * Compact completion badge for industry hubs (Band 4) and `/preparacion/ejercicios` cards.
 * Returns `null` during SSR and whenever the industry simulator has not been completed locally.
 */
export function HubExerciseStatus({
  slug,
  compact = false,
}: {
  slug: IndustrySlug | string;
  compact?: boolean;
}) {
  const snapshot = useSyncExternalStore(
    subscribeExerciseDone,
    getDoneExercisesSnapshot,
    () => SERVER_SNAPSHOT,
  );
  const completed = splitDoneExercisesSnapshot(snapshot).includes(slug);

  if (!completed) {
    return null;
  }

  return (
    <span className={`${styles.badge} ${compact ? styles.compact : ""}`}>
      <Icon name="check" size={14} className={styles.icon} />
      Completado en este navegador
    </span>
  );
}
