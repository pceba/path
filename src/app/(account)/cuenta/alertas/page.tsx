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

type Search = Promise<Record<string, string | undefined>>;

export default async function AlertasPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const fromCalendar = sp.origen === "calendario";
  const requestedIndustry = sp.industria ? toUiIndustry(sp.industria) : null;
  const contextParams = new URLSearchParams();
  if (fromCalendar) contextParams.set("origen", "calendario");
  if (requestedIndustry) contextParams.set("industria", requestedIndustry);
  const contextQs = contextParams.toString();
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
      .select("industries, roles, skills, locations, remote, active")
      .maybeSingle(),
  ]);

  const profile = profileRes.data;
  assertOnboarded(profile, nextPath);
  const sub = subRes.data;

  const live = process.env.ALERTS_LIVE === "true";
  const error = sp.error ? (ERRORS[sp.error] ?? null) : null;
  const done = Object.keys(DONE).find((k) => sp[k]);

  const accountIndustries =
    !sub && !requestedIndustry ? normalizeTargetIndustries(profile.target_industries).slugs : [];

  const initial: FormValues = {
    industries: sub
      ? (sub.industries ?? []).flatMap((i: string) => toUiIndustry(i) ?? [])
      : requestedIndustry
        ? [requestedIndustry]
        : [],
    roles: (sub?.roles ?? []).join(", "),
    skills: (sub?.skills ?? []).join(", "),
    locations: (sub?.locations ?? []).join(", "),
    remote: (sub?.remote as FormValues["remote"]) ?? "any",
  };

  const calendarProgrammes =
    !sub && sp.paso === "2"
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
        ) : sp.paso === "2" ? (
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
            <ul className={styles.points}>
              <li>Un email por semana como máximo, y solo con ofertas nuevas que encajan.</li>
              <li>Usamos únicamente tus preferencias de aviso, nunca tu CV.</li>
              <li>Puedes pausar o borrar la suscripción cuando quieras.</li>
            </ul>
            <form action={giveConsent} className={styles.form}>
              {fromCalendar ? <input type="hidden" name="origen" value="calendario" /> : null}
              {requestedIndustry ? (
                <input type="hidden" name="industria" value={requestedIndustry} />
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
