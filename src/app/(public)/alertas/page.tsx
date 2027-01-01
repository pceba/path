import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Heading, Text } from "@/components/ui/Typography";
import {
  formatAlertCriteria,
  hasOfferCriteria,
  parseAlertSearchParams,
  toAlertSearchParams,
} from "@/lib/alerts/search-params";
import { createClient } from "@/lib/supabase/server";
import styles from "@/components/alerts/alerts.module.css";

export const metadata: Metadata = {
  title: "Alertas de ofertas por email",
  description:
    "Un resumen por semana con las ofertas junior nuevas que encajan con lo que buscas. Sin ofertas nuevas, no te escribimos.",
};

/**
 * Public explainer for the email alerts. It reads the session only to point the button at the right
 * place: signed out goes through sign-in and lands on the preferences; signed in goes straight there.
 * Nothing here needs an account to read.
 */
async function loadState(): Promise<{ signedIn: boolean; hasAlerts: boolean }> {
  const supabase = await createClient();
  if (!supabase) return { signedIn: false, hasAlerts: false };
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { signedIn: false, hasAlerts: false };
  const { data: sub } = await supabase.from("alert_subscriptions").select("active").maybeSingle();
  return { signedIn: true, hasAlerts: Boolean(sub) };
}

type Search = Promise<Record<string, string | string[] | undefined>>;

export default async function AlertasPublicPage({ searchParams }: { searchParams: Search }) {
  const [sp, { signedIn, hasAlerts }] = await Promise.all([searchParams, loadState()]);
  const live = process.env.ALERTS_LIVE === "true";
  const alertQuery = parseAlertSearchParams(sp);
  const fromCalendar = alertQuery.origin === "calendario";
  const fromOffers = alertQuery.origin === "ofertas" && hasOfferCriteria(alertQuery);
  const offerCriteria = fromOffers ? formatAlertCriteria(alertQuery) : [];

  const qs = toAlertSearchParams(alertQuery).toString();
  const accountHref = qs ? `/cuenta/alertas?${qs}` : "/cuenta/alertas";
  const ctaHref = signedIn
    ? accountHref
    : qs
      ? `/entrar?next=${encodeURIComponent(accountHref)}`
      : "/entrar?next=/cuenta/alertas";

  return (
    <Page wide>
      <PageHeader
        eyebrow="Oportunidades"
        title="Alertas de ofertas por email"
        lead="Un resumen por semana con las ofertas junior nuevas que encajan con lo que buscas. Si esa semana no hay nada nuevo para ti, no te escribimos."
      />

      <div className={styles.stack}>
        {!live ? <Notice>Los envíos aún están en pruebas.</Notice> : null}
        {fromCalendar ? (
          <Notice>
            Al configurar las alertas, preseleccionaremos las industrias de los programas que sigues
            en este navegador.
          </Notice>
        ) : null}
        {fromOffers ? (
          <Notice>
            Al configurar las alertas, preseleccionaremos tu búsqueda de ofertas:{" "}
            {offerCriteria.join(", ")}.
          </Notice>
        ) : null}

        <section aria-labelledby="como-funcionan" className={styles.infoSection}>
          <Heading level="h2" id="como-funcionan">
            Cómo funcionan
          </Heading>
          <ul className={styles.points}>
            <li>
              Eliges tus industrias y, si quieres, puestos, ciudades y si buscas remoto o
              presencial.
            </li>
            <li>
              Una vez por semana, solo si hay ofertas nuevas desde tu último aviso, recibes un único
              email con las que mejor encajan, hasta diez.
            </li>
            <li>Cada email enlaza al anuncio original y lleva un enlace para darte de baja.</li>
          </ul>
        </section>

        <section aria-labelledby="que-guardamos" className={styles.infoSection}>
          <Heading level="h2" id="que-guardamos">
            Qué guardamos
          </Heading>
          <Text>
            Solo tus preferencias de aviso y tu correo, nunca tu CV. Necesitas una cuenta, que se
            crea con un enlace de un solo uso, y tener 16 años o más. Puedes pausar o borrar las
            alertas cuando quieras.
          </Text>
        </section>

        <div className={styles.actions}>
          <ButtonLink href={ctaHref} variant="primary">
            {hasAlerts ? "Gestionar alertas" : "Activar alertas"}
          </ButtonLink>
          <ButtonLink href="/ofertas" variant="secondary">
            Ver las ofertas
          </ButtonLink>
        </div>
      </div>
    </Page>
  );
}
