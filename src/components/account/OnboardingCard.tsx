"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { announce } from "@/components/ui/LiveRegion";
import { Progress } from "@/components/ui/Progress";
import { ROUTES } from "@/components/ui/site-data";
import { Tag } from "@/components/ui/Tag";
import { loadProfile } from "@/components/match/profile-store";
import { GUIDE_PROGRESS_EVENT, readAllProgress } from "@/lib/guide/progress";
import { loadLocal } from "@/lib/tracker/store";
import {
  currentStep,
  dismissOnboarding,
  doneSteps,
  loadState,
  ONBOARDING_EVENT,
  restoreOnboarding,
  STEP_IDS,
  type OnboardingState,
  type StepId,
} from "@/lib/onboarding/state";
import styles from "./account-ui.module.css";

export const STEP_LINKS: Record<StepId, { label: string; href: string }> = {
  diagnostico: { label: "Hacer el diagnóstico", href: ROUTES.diagnostic },
  guia: { label: "Elegir una guía", href: ROUTES.industries },
  encaje: { label: "Probar Encaje", href: ROUTES.fit },
  candidatura: { label: "Añadir una candidatura", href: ROUTES.tracker },
};

export interface OnboardingCardProps {
  remoteApplications: number;
  hasTargetIndustries?: boolean;
}

export function readDetectedSteps({
  remoteApplications,
  hasTargetIndustries = false,
}: OnboardingCardProps): OnboardingState {
  const detected: OnboardingState = {};
  if (hasTargetIndustries) detected.diagnostico = true;
  if (Object.keys(readAllProgress()).length > 0) detected.guia = true;
  if (loadProfile()) detected.encaje = true;
  if (remoteApplications > 0 || loadLocal().length > 0) detected.candidatura = true;
  return detected;
}

export function getOnboardingViewModel(state: OnboardingState, detected: OnboardingState) {
  const done = doneSteps(state, detected);
  const next = currentStep(done);
  return {
    done,
    next,
    nextAction: next ? STEP_LINKS[next] : null,
    completed: next === null,
    dismissed: state.dismissed === true,
  };
}

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(GUIDE_PROGRESS_EVENT, cb);
  window.addEventListener(ONBOARDING_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(GUIDE_PROGRESS_EVENT, cb);
    window.removeEventListener(ONBOARDING_EVENT, cb);
  };
}

/**
 * Tracks the four-step onboarding path on `/cuenta`. Auto-detects progress from account props
 * (`target_industries`, synced `applications`) and browser-local signals (`path.onboarding.v1`,
 * `path:guide-read`, Encaje profile, and local tracker), links straight to the next incomplete
 * tool, and can be dismissed locally in this browser.
 */
export function OnboardingCard({
  remoteApplications,
  hasTargetIndustries = false,
}: OnboardingCardProps) {
  const snapshot = useSyncExternalStore(
    subscribe,
    () =>
      JSON.stringify({
        state: loadState(),
        detected: readDetectedSteps({ remoteApplications, hasTargetIndustries }),
      }),
    () => "",
  );
  const ready = snapshot !== "";
  const { state, detected } = ready
    ? (JSON.parse(snapshot) as { state: OnboardingState; detected: OnboardingState })
    : { state: {}, detected: {} };
  const view = getOnboardingViewModel(state, detected);
  const [fallbackDismissed, setFallbackDismissed] = useState<boolean | null>(null);
  const dismissButtonRef = useRef<HTMLButtonElement | null>(null);
  const restoreButtonRef = useRef<HTMLButtonElement | null>(null);
  const pendingFocusRef = useRef<"restore" | "dismiss" | null>(null);
  const dismissed = fallbackDismissed ?? view.dismissed;

  useEffect(() => {
    if (!ready) return;
    if (pendingFocusRef.current === "restore" && dismissed) {
      pendingFocusRef.current = null;
      restoreButtonRef.current?.focus();
    } else if (pendingFocusRef.current === "dismiss" && !dismissed) {
      pendingFocusRef.current = null;
      dismissButtonRef.current?.focus();
    }
  }, [ready, dismissed]);

  function handleDismiss() {
    pendingFocusRef.current = "restore";
    dismissOnboarding();
    setFallbackDismissed(loadState().dismissed === true ? null : true);
    announce("Tarjeta Tu camino ocultada.");
  }

  function handleRestore() {
    pendingFocusRef.current = "dismiss";
    restoreOnboarding();
    setFallbackDismissed(loadState().dismissed === true ? false : null);
    announce("Tarjeta Tu camino restaurada.");
  }

  if (ready && dismissed) {
    return (
      <div className={styles.wide}>
        <div className={styles.onboardRestore}>
          <p className={styles.onboardRestoreText}>Tu camino está oculto.</p>
          <Button
            ref={restoreButtonRef}
            variant="ghost"
            onClick={handleRestore}
            aria-label="Mostrar Tu camino"
          >
            Mostrar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <section aria-labelledby="onboarding-heading" className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 id="onboarding-heading" className={styles.sectionTitle}>
          Tu camino
        </h2>
        {ready && view.completed ? <Tag tone="success">Completado</Tag> : null}
      </div>
      <div className={styles.sectionBody}>
        <div className={styles.onboard}>
          <Progress
            variant="ring"
            label="Pasos del camino completados"
            value={ready ? view.done.size : 0}
            max={STEP_IDS.length}
          />
          <p className={styles.onboardText}>
            <strong>{ready ? `${view.done.size} de ${STEP_IDS.length} pasos hechos` : " "}</strong>
            <span className={styles.muted}>
              {ready && view.completed
                ? "Ya has completado los cuatro pasos. Puedes ocultar esta tarjeta para ver tus candidaturas arriba."
                : "Diagnóstico, guía, Encaje y tu primera candidatura (progreso local)."}
            </span>
          </p>
        </div>
      </div>
      <div className={styles.row}>
        {view.nextAction ? (
          <ButtonLink href={view.nextAction.href} variant="accent" arrow>
            {view.nextAction.label}
          </ButtonLink>
        ) : null}
        <Button
          ref={dismissButtonRef}
          variant={view.completed ? "secondary" : "ghost"}
          onClick={handleDismiss}
          aria-label="Ocultar Tu camino"
        >
          Ocultar
        </Button>
      </div>
    </section>
  );
}
