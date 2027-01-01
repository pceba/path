"use client";

import { useMemo, useSyncExternalStore } from "react";
import { Checkbox, Field, Fieldset, Input } from "@/components/ui/Form";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { loadProfile } from "@/components/match/profile-store";
import { ALERT_INDUSTRIES } from "@/lib/alerts/industries";
import { LIMITS } from "@/lib/alerts/validate";
import {
  mergeAlertPrefill,
  type AlertFormValues,
  type CalendarProgrammeRef,
} from "@/lib/alerts/watchlist-prefill";
import { readWatchlist } from "@/lib/calendar/watchlist";
import styles from "./alerts.module.css";

export type FormValues = AlertFormValues;

const noop = () => () => {};

/**
 * Preferences form. For a new subscription it starts from the Encaje profile and/or calendar
 * watchlist saved in this browser (if any); the form remounts once when browser storage is read,
 * so the fields stay uncontrolled.
 */
export function PreferencesForm({
  action,
  initial,
  prefillFromProfile,
  accountIndustries = [],
  calendarProgrammes = [],
  submitLabel,
  pendingLabel = "Guardando…",
}: {
  action: (formData: FormData) => void | Promise<void>;
  initial: FormValues;
  prefillFromProfile: boolean;
  accountIndustries?: readonly string[];
  calendarProgrammes?: readonly CalendarProgrammeRef[];
  submitLabel: string;
  pendingLabel?: string;
}) {
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const prefill = useMemo(() => {
    if (!prefillFromProfile) {
      return { values: initial, source: "none" as const, watchedFirms: [] as string[] };
    }
    return mergeAlertPrefill({
      initial,
      accountIndustries,
      profile: hydrated ? loadProfile() : null,
      watchedKeys: hydrated ? readWatchlist() : [],
      programmes: calendarProgrammes,
    });
  }, [hydrated, prefillFromProfile, initial, accountIndustries, calendarProgrammes]);

  const { values, source, watchedFirms } = prefill;
  const formKey = source === "none" ? "base" : `from-${source}-${values.industries.join(",")}`;

  const prefillMessage =
    source === "all"
      ? "Hemos preseleccionado los sectores que guardaste en tu perfil, tu perfil de Encaje y las industrias de los programas que sigues en el calendario. Puedes cambiarlo."
      : source === "account-profile"
        ? "Hemos preseleccionado los sectores que guardaste en tu perfil y tu perfil de Encaje. Puedes cambiarlo."
        : source === "account-watchlist"
          ? "Hemos preseleccionado los sectores que guardaste en tu perfil y las industrias de los programas que sigues en el calendario. Puedes cambiarlo."
          : source === "account"
            ? "Hemos preseleccionado los sectores que elegiste en tu perfil. Puedes cambiarlos."
            : source === "both"
              ? "Hemos preseleccionado esto con tu perfil de Encaje y las industrias de los programas que sigues en el calendario. Puedes cambiarlo."
              : source === "watchlist"
                ? "Hemos preseleccionado las industrias de los programas que sigues en el calendario. Puedes cambiarlo."
                : source === "profile"
                  ? "Hemos rellenado esto con tu perfil de Encaje. Puedes cambiarlo."
                  : null;

  return (
    <form key={formKey} action={action} className={styles.form}>
      {prefillMessage ? (
        watchedFirms.length > 0 ? (
          <div className={styles.prefillNote}>
            <p className={styles.note}>{prefillMessage}</p>
            <p className={styles.watchedFirms}>
              <span className={styles.watchedFirmsLabel}>
                Programas seguidos en este navegador:
              </span>{" "}
              {watchedFirms.join(", ")}.
            </p>
          </div>
        ) : (
          <p className={styles.note}>{prefillMessage}</p>
        )
      ) : null}
      <Fieldset legend="Industrias">
        <div className={styles.checks}>
          {ALERT_INDUSTRIES.map((i) => (
            <Checkbox
              key={i.ui}
              name="industries"
              value={i.ui}
              defaultChecked={values.industries.includes(i.ui)}
            >
              {i.label}
            </Checkbox>
          ))}
        </div>
      </Fieldset>
      <Field
        id="al-roles"
        label="Puestos"
        hint={`Separados por comas, hasta ${LIMITS.roles}. Ej.: analista, becario`}
      >
        <Input id="al-roles" name="roles" defaultValue={values.roles} />
      </Field>
      <Field
        id="al-skills"
        label="Habilidades"
        hint={`Separadas por comas, hasta ${LIMITS.skills}. Ej.: SQL, Excel`}
      >
        <Input id="al-skills" name="skills" defaultValue={values.skills} />
      </Field>
      <Field
        id="al-locations"
        label="Ciudades"
        hint={`Separadas por comas, hasta ${LIMITS.locations}. Ej.: Madrid, Barcelona`}
      >
        <Input id="al-locations" name="locations" defaultValue={values.locations} />
      </Field>
      <Field id="al-remote" label="Trabajo remoto">
        <select id="al-remote" name="remote" className={styles.select} defaultValue={values.remote}>
          <option value="any">Me da igual</option>
          <option value="remote">Solo remoto</option>
          <option value="onsite">Solo presencial</option>
        </select>
      </Field>
      <Checkbox
        name="include_followed_companies"
        defaultChecked={values.includeFollowedCompanies ?? true}
      >
        Recibir avisos de las empresas que sigo
      </Checkbox>
      <div className={styles.actions}>
        <SubmitButton pendingLabel={pendingLabel}>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
