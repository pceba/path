"use client";

import { useMemo, useSyncExternalStore } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Tag } from "@/components/ui/Tag";
import { loadProfile } from "@/components/match/profile-store";
import { INDUSTRY_LABELS } from "@/lib/postings/types";
import styles from "./account-ui.module.css";

const noop = () => () => {};

/** The Encaje profile lives in this browser only, so the summary is read on the client. */
export function EncajeCard() {
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const profile = useMemo(() => (hydrated ? loadProfile() : null), [hydrated]);

  return (
    <Card
      headingLevel="h2"
      title="Encaje"
      footer={
        <div>
          <ButtonLink href="/encaje" variant="secondary">
            {profile ? "Ver mis ofertas" : "Crear mi perfil"}
          </ButtonLink>
        </div>
      }
    >
      {profile ? (
        <>
          <p>Tu perfil guardado en este navegador:</p>
          <p className={styles.row}>
            {profile.industries.length > 0 ? (
              profile.industries.map((i) => <Tag key={i}>{INDUSTRY_LABELS[i]}</Tag>)
            ) : (
              <span className={styles.muted}>Sin industrias elegidas</span>
            )}
          </p>
          <p className={styles.muted}>
            {profile.skills.length} habilidades, {profile.locations.length} ciudades
          </p>
        </>
      ) : (
        <p>
          Sube tu CV (se lee en tu navegador, no sale de él) y te ordenamos las ofertas según lo que
          encaja contigo.
        </p>
      )}
    </Card>
  );
}
