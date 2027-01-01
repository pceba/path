import type { Metadata } from "next";
import { AlertasCalendarNotice, AlertasCtaButton } from "@/components/alerts/PublicAlertsQuery";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Heading, Text } from "@/components/ui/Typography";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import styles from "@/components/alerts/alerts.module.css";

export const metadata: Metadata = {
  title: "Alertas de ofertas por email",
  description:
    "Un resumen por semana con las ofertas junior nuevas que encajan con lo que buscas. Sin ofertas nuevas, no te escribimos.",
};

/**
 * Public explainer for the email alerts. Rendered statically with zero session or database calls;
 * clicking the primary CTA routes through `/cuenta/alertas` (which redirects anonymous visitors
 * through `/entrar?next=...` with query parameters intact).
 */
export default function AlertasPublicPage() {
  const live = process.env.ALERTS_LIVE === "true";

  return (
    <>
      <Page wide>
        <PageHeader
          eyebrow="Oportunidades"
          title="Alertas de ofertas por email"
          lead="Un resumen por semana con las ofertas junior nuevas que encajan con lo que buscas. Si esa semana no hay nada nuevo para ti, no te escribimos."
        />

        <div className={styles.stack}>
          {!live ? <Notice>Los envíos aún están en pruebas.</Notice> : null}
          <AlertasCalendarNotice />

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
                Una vez por semana, solo si hay ofertas nuevas desde tu último aviso, recibes un
                único email con las que mejor encajan, hasta diez.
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
            <AlertasCtaButton />
            <ButtonLink href="/ofertas" variant="secondary">
              Ver las ofertas
            </ButtonLink>
          </div>
        </div>
      </Page>
      <NextStepBand actions={[NEXT_STEP_ACTIONS.fit, NEXT_STEP_ACTIONS.calendar]} />
    </>
  );
}
