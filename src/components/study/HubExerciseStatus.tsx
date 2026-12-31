"use client";

import { useSyncExternalStore } from "react";
import { Tag } from "@/components/ui/Tag";
import type { IndustrySlug } from "../../../content/catalog";
import {
  getDoneExercisesSnapshot,
  splitDoneExercisesSnapshot,
  subscribeExerciseDone,
} from "@/lib/exercises/done-store";

const SERVER_SNAPSHOT = "";

/**
 * Compact completion badge for industry hubs (Band 4) and `/preparacion/ejercicios` cards.
 * Returns `null` during SSR and whenever the industry simulator has not been completed locally.
 */
export function HubExerciseStatus({ slug }: { slug: IndustrySlug | string; compact?: boolean }) {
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
    <Tag tone="success" variant="outline">
      Completado en este navegador
    </Tag>
  );
}
