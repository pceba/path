"use client";

import { useSyncExternalStore } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Progress } from "@/components/ui/Progress";
import { loadProfile } from "@/components/match/profile-store";
import { loadLocal } from "@/lib/tracker/store";
import {
  currentStep,
  doneSteps,
  loadState,
  STEP_IDS,
  type OnboardingState,
  type StepId,
} from "@/lib/onboarding/state";
import styles from "./account-ui.module.css";

const NEXT: Record<StepId, string> = {
  diagnostico: "Hacer el diagnóstico",
  guia: "Elegir una guía",
  encaje: "Probar Encaje",
  candidatura: "Añadir una candidatura",
};

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

/**
 * How far the visitor got on the four-step path (`/empezar`). Reads the same browser state as
 * that page (`path.onboarding.v1` plus the local profile and tracker); signed-in applications
 * kept in Supabase count too, so the step is not "pending" for someone who already has a board.
 */
export function OnboardingCard({ remoteApplications }: { remoteApplications: number }) {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => {
      const detected: OnboardingState = {};
      if (loadProfile()) detected.encaje = true;
      if (remoteApplications > 0 || loadLocal().length > 0) detected.candidatura = true;
      return JSON.stringify({ state: loadState(), detected });
    },
    () => "",
  );
  const ready = snapshot !== "";
  const { state, detected } = ready
    ? (JSON.parse(snapshot) as { state: OnboardingState; detected: OnboardingState })
    : { state: {}, detected: {} };
  const done = doneSteps(state, detected);
  const next = currentStep(done);

  return (
    <Card
      headingLevel="h2"
      title="Tu camino"
      footer={
        <div>
          <ButtonLink href="/empezar" variant={next ? "accent" : "secondary"} arrow={Boolean(next)}>
            {next ? NEXT[next] : "Repasar los pasos"}
          </ButtonLink>
        </div>
      }
    >
      <div className={styles.onboard}>
        <Progress
          variant="ring"
          label="Pasos del camino completados"
          value={ready ? done.size : 0}
          max={STEP_IDS.length}
        />
        <p className={styles.onboardText}>
          <strong>{ready ? `${done.size} de ${STEP_IDS.length} pasos hechos` : " "}</strong>
          <span className={styles.muted}>
            Diagnóstico, guía, Encaje y tu primera candidatura. Se guarda en este navegador.
          </span>
        </p>
      </div>
    </Card>
  );
}
