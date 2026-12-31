import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import { ButtonLink, Heading, Notice, Page, PageHeader, Text } from "@/components/ui";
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

export default async function AlertasPublicPage() {
  const { signedIn, hasAlerts } = await loadState();
  const live = process.env.ALERTS_LIVE === "true";

  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="alerts" />}
        eyebrow="Oportunidades"
        title="Alertas de ofertas por email"
        lead="Un resumen por semana con las ofertas junior nuevas que encajan con lo que buscas. Si esa semana no hay nada nuevo para ti, no te escribimos."
      />

      <div className={styles.stack}>
        {!live ? <Notice>Los envíos aún están en pruebas.</Notice> : null}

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
          <ButtonLink
            href={signedIn ? "/cuenta/alertas" : "/entrar?next=/cuenta/alertas"}
            variant="primary"
          >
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
