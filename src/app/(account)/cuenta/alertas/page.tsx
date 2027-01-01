import type { Metadata } from "next";
import { assertOnboarded, requireAccountAuth } from "../onboarding";
import { Checkbox, Panel } from "@/components/ui/Form";
import { Notice } from "@/components/ui/Notice";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Tag } from "@/components/ui/Tag";
import { DeleteSubscription } from "@/components/alerts/DeleteSubscription";
import { PreferencesForm, type FormValues } from "@/components/alerts/PreferencesForm";
import { toUiIndustry } from "@/lib/alerts/industries";
import {
  alertCityLabel,
  formatAlertCriteria,
  hasOfferCriteria,
  parseAlertSearchParams,
  toAlertSearchParams,
} from "@/lib/alerts/search-params";
import { loadProgrammes } from "@/lib/calendar/programmes";
import { programmeKey } from "@/lib/calendar/watchlist";
import { normalizeTargetIndustries } from "@/lib/profile/target-industries";
import {
  deleteSubscription,
  giveConsent,
  setActive,
  subscribe,
  updatePreferences,
} from "./actions";
import styles from "@/components/alerts/alerts.module.css";

export const metadata: Metadata = { title: "Avisos por email", robots: { index: false } };

const ERRORS: Record<string, string> = {
  consentimiento: "Marca la casilla para activar los avisos.",
  datos:
    "Revisa las preferencias: elige al menos una industria y respeta los límites de cada lista.",
  guardar: "No hemos podido guardar los cambios. Inténtalo de nuevo.",
};
const DONE: Record<string, string> = {
  guardado: "Guardado.",
  pausada: "Avisos en pausa. No recibirás emails hasta que los reanudes.",
  reanudada: "Avisos reanudados.",
  eliminada: "Suscripción eliminada.",
};

type Search = Promise<Record<string, string | string[] | undefined>>;

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AlertasPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const alertQuery = parseAlertSearchParams(sp);
  const fromCalendar = alertQuery.origin === "calendario";
  const fromOffers = alertQuery.origin === "ofertas" && hasOfferCriteria(alertQuery);
  const offerCriteria = fromOffers ? formatAlertCriteria(alertQuery) : [];
  const contextQs = toAlertSearchParams(alertQuery).toString();
  const nextPath = contextQs ? `/cuenta/alertas?${contextQs}` : "/cuenta/alertas";

  const { supabase, user } = await requireAccountAuth(nextPath);

  const [profileRes, subRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("onboarded_at, target_industries")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("alert_subscriptions")
      .select("industries, roles, skills, locations, remote, active, include_followed_companies")
      .maybeSingle(),
  ]);

  const profile = profileRes.data;
  assertOnboarded(profile, nextPath);
  const sub = subRes.data;

  const live = process.env.ALERTS_LIVE === "true";
  const rawError = firstParam(sp.error);
  const error = rawError ? (ERRORS[rawError] ?? null) : null;
  const done = Object.keys(DONE).find((k) => firstParam(sp[k]));
  const step = firstParam(sp.paso);
  const cityLabel = alertCityLabel(alertQuery.city);

  const accountIndustries =
    !sub && !alertQuery.industry ? normalizeTargetIndustries(profile.target_industries).slugs : [];

  const initial: FormValues = sub
    ? {
        industries: (sub.industries ?? []).flatMap((i: string) => toUiIndustry(i) ?? []),
        roles: (sub.roles ?? []).join(", "),
        skills: (sub.skills ?? []).join(", "),
        locations: (sub.locations ?? []).join(", "),
        remote: (sub.remote as FormValues["remote"]) ?? "any",
        includeFollowedCompanies: sub.include_followed_companies ?? true,
      }
    : {
        industries: alertQuery.industry ? [alertQuery.industry] : [],
        roles: alertQuery.role ?? "",
        skills: "",
        locations: cityLabel ?? "",
        remote: alertQuery.remote ? "remote" : "any",
        includeFollowedCompanies: true,
      };

  const calendarProgrammes =
    !sub && step === "2"
      ? loadProgrammes().programmes.map((p) => ({
          key: programmeKey(p),
          firm: p.firm,
          industry: p.industry,
        }))
      : [];

  return (
    <Page wide>
      <PageHeader
        trail={[{ href: "/cuenta", label: "Mi cuenta" }]}
        title="Avisos por email"
        lead="Te escribimos como máximo una vez por semana, solo si hay ofertas nuevas que encajan con lo que buscas. Cada email lleva un enlace para darte de baja con un clic."
      />

      <div className={styles.stack}>
        {!live ? <Notice>Los envíos aún están en pruebas.</Notice> : null}
        {error ? <Notice tone="alert">{error}</Notice> : null}
        {done ? <Notice>{DONE[done]}</Notice> : null}
        {sub && fromOffers ? (
          <Notice>
            Ya tienes una suscripción de avisos y no hemos cambiado tus preferencias guardadas.
            Filtros traídos desde ofertas: {offerCriteria.join(", ")}. Si quieres, añádelos abajo y
            guarda los cambios.
          </Notice>
        ) : null}

        {sub ? (
          <>
            <Panel title="Estado">
              <p>
                <Tag tone={sub.active ? "success" : "muted"}>
                  {sub.active ? "Activa" : "En pausa"}
                </Tag>
              </p>
              <form action={setActive} className={styles.actions}>
                <input type="hidden" name="active" value={sub.active ? "false" : "true"} />
                <SubmitButton
                  variant="secondary"
                  pendingLabel={sub.active ? "Pausando…" : "Reanudando…"}
                >
                  {sub.active ? "Pausar avisos" : "Reanudar avisos"}
                </SubmitButton>
              </form>
            </Panel>
            <Panel title="Qué quieres recibir">
              <PreferencesForm
                action={updatePreferences}
                initial={initial}
                prefillFromProfile={false}
                submitLabel="Guardar cambios"
              />
            </Panel>
            <Panel title="Eliminar">
              <p>Borra tu suscripción y tus preferencias de avisos.</p>
              <DeleteSubscription action={deleteSubscription} />
            </Panel>
          </>
        ) : step === "2" ? (
          <Panel title="Paso 2: qué quieres recibir">
            <PreferencesForm
              action={subscribe}
              initial={initial}
              prefillFromProfile
              accountIndustries={accountIndustries}
              calendarProgrammes={calendarProgrammes}
              submitLabel="Activar avisos"
              pendingLabel="Activando…"
            />
          </Panel>
        ) : (
          <Panel title="Paso 1: tu permiso">
            {fromCalendar ? (
              <p className={styles.note}>
                En el siguiente paso preseleccionaremos las industrias de los programas que sigues
                en este navegador.
              </p>
            ) : null}
            {fromOffers ? (
              <p className={styles.note}>
                En el siguiente paso preseleccionaremos tu búsqueda de ofertas:{" "}
                {offerCriteria.join(", ")}.
              </p>
            ) : null}
            <ul className={styles.points}>
              <li>Un email por semana como máximo, y solo con ofertas nuevas que encajan.</li>
              <li>Usamos únicamente tus preferencias de aviso, nunca tu CV.</li>
              <li>Puedes pausar o borrar la suscripción cuando quieras.</li>
            </ul>
            <form action={giveConsent} className={styles.form}>
              {alertQuery.origin ? (
                <input type="hidden" name="origen" value={alertQuery.origin} />
              ) : null}
              {alertQuery.industry ? (
                <input type="hidden" name="industria" value={alertQuery.industry} />
              ) : null}
              {alertQuery.city ? (
                <input type="hidden" name="ciudad" value={alertQuery.city} />
              ) : null}
              {alertQuery.remote ? <input type="hidden" name="remoto" value="1" /> : null}
              {alertQuery.role ? (
                <input type="hidden" name="puesto" value={alertQuery.role} />
              ) : null}
              <Checkbox name="opt_in" required>
                Quiero recibir avisos por email con ofertas nuevas.
              </Checkbox>
              <div className={styles.actions}>
                <SubmitButton pendingLabel="Guardando…">Continuar</SubmitButton>
              </div>
            </form>
          </Panel>
        )}
      </div>
    </Page>
  );
}
