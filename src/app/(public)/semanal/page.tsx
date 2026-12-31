import type { Metadata } from "next";
import { INDUSTRIES } from "../../../../content/catalog";
import { ISSUES, WEEKLY_SECTIONS } from "../../../../content/semanal/issues";
import { Scene } from "@/components/art/Scene";
import { NewsletterForm } from "@/components/newsletter/NewsletterForm";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Notice } from "@/components/ui/Notice";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Tag } from "@/components/ui/Tag";
import { Heading } from "@/components/ui/Typography";
import { isNewsletterEnabled } from "@/lib/newsletter/validation";
import styles from "./semanal.module.css";

export const metadata: Metadata = {
  title: "Path Semanal",
  description:
    "El boletín semanal de Path cada domingo: convocatorias que abren, eventos, un capítulo de guía, un dato con fuente y un consejo práctico.",
  alternates: { canonical: "/semanal" },
};

const STATUS_MESSAGES: Record<string, { tone: "status" | "alert"; text: string }> = {
  confirmado: {
    tone: "status",
    text: "Suscripción confirmada. Recibirás Path Semanal los domingos por la tarde cuando arranque la temporada.",
  },
  baja: {
    tone: "status",
    text: "Baja completada. Si estabas en la lista, hemos borrado tu correo y tus preferencias de forma permanente.",
  },
  "enlace-no-valido": {
    tone: "alert",
    text: "Ese enlace ya no es válido o ha caducado. Si quieres suscribirte, vuelve a enviar el formulario.",
  },
};

export default async function SemanalPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  const { estado } = await searchParams;
  const statusBanner =
    typeof estado === "string" && Object.hasOwn(STATUS_MESSAGES, estado)
      ? STATUS_MESSAGES[estado]
      : undefined;
  const enabled = isNewsletterEnabled();
  const industryOptions = INDUSTRIES.map((industry) => ({
    slug: industry.slug,
    label: industry.title,
  }));

  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="newsletter" />}
        eyebrow="Oportunidades"
        title="Path Semanal"
        lead="Un correo cada domingo por la tarde con lo que abre esa semana, eventos cercanos, un capítulo de guía, un dato con fuente y un consejo práctico."
      />

      {statusBanner ? (
        <div className={styles.banner}>
          <Notice tone={statusBanner.tone}>{statusBanner.text}</Notice>
        </div>
      ) : null}

      <div className={styles.layout}>
        <div className={styles.infoColumn}>
          <section className={styles.section} aria-labelledby="que-trae-titulo">
            <div className={styles.head}>
              <Heading level="h2" id="que-trae-titulo">
                Qué trae cada domingo
              </Heading>
              <p className={styles.sectionLead}>
                Cinco bloques cortos en el mismo formato cada semana. Sin ruido ni correos diarios.
              </p>
            </div>
            <ol className={styles.weeklyList}>
              {WEEKLY_SECTIONS.map((item) => (
                <li key={item.order} className={styles.weeklyItem}>
                  <span className={styles.weeklyOrder} aria-hidden="true">
                    {item.order}
                  </span>
                  <div className={styles.weeklyBody}>
                    <h3 className={styles.weeklyTitle}>{item.title}</h3>
                    <p className={styles.weeklyDesc}>{item.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className={styles.section} aria-labelledby="privacidad-titulo">
            <Heading level="h2" id="privacidad-titulo">
              Privacidad y control
            </Heading>
            <ul className={styles.privacyList}>
              <li className={styles.privacyItem}>
                <strong>Sin píxeles de apertura ni rastreo de clics.</strong> No medimos quién abre
                el correo ni en qué enlace pinchas.
              </li>
              <li className={styles.privacyItem}>
                <strong>Doble confirmación (double opt-in).</strong> No recibes ningún envío hasta
                que confirmas tu dirección desde el primer correo de verificación.
              </li>
              <li className={styles.privacyItem}>
                <strong>Baja en un clic.</strong> Cada envío incluye un enlace de baja directa que
                borra tu correo y tus preferencias de la base de datos.
              </li>
              <li className={styles.privacyItem}>
                <strong>Tus intereses por industria solo se agregan de forma anónima.</strong>{" "}
                Usamos los sectores que eliges para publicar totales agregados por industria, sin
                perfiles individuales ni cesión de datos.
              </li>
            </ul>
          </section>
        </div>

        <div className={styles.formColumn}>
          <NewsletterForm enabled={enabled} industries={industryOptions} />
        </div>
      </div>

      <section className={styles.archive} aria-labelledby="archivo-titulo">
        <Heading level="h2" id="archivo-titulo">
          Archivo de números
        </Heading>

        {ISSUES.length === 0 ? (
          <EmptyState title="Todavía no hay números publicados" headingLevel="h3">
            Los números publicados aparecerán aquí a partir del lanzamiento de 2027.
          </EmptyState>
        ) : (
          <div className={styles.archiveGrid}>
            {ISSUES.map((issue) => (
              <Card
                key={issue.slug}
                title={issue.title}
                eyebrow={`Número ${issue.number}`}
                action={<Tag tone="neutral">{issue.publishedAt}</Tag>}
                headingLevel="h3"
              >
                <p>{issue.summary}</p>
                {issue.highlights.length > 0 ? (
                  <ul className={styles.highlights}>
                    {issue.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </section>
    </Page>
  );
}
