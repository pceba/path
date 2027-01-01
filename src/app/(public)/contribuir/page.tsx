import type { Metadata } from "next";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { ButtonLink } from "@/components/ui/Button";
import { Callout } from "@/components/ui/Callout";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Timeline } from "@/components/ui/Timeline";
import { Heading, Text } from "@/components/ui/Typography";
import { ROUTES } from "@/components/ui/site-data";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import styles from "./contribuir.module.css";
import { SubmissionForm } from "./SubmissionForm";
import { resolveSubmissionKind } from "./submission-helpers";

export const metadata: Metadata = {
  title: "Contribuir como profesional",
  description:
    "Revisa una guía, propón una fuente o registra una asociación o evento en Path. Qué pedimos, cómo es el proceso y formulario directo de envío.",
};

const ASKS: readonly { title: string; body: string }[] = [
  {
    title: "Fuentes verificables",
    body: "Cada dato de una guía cita una fuente en su ficha: web oficial, estudio con nombre o normativa. Si una cifra sale de tu experiencia, la anotamos como tal y no como dato.",
  },
  {
    title: "Tu nombre y fecha en la página",
    body: "Una revisión queda registrada con tu nombre (o el que prefieras) y la fecha. Si prefieres no figurar, también vale: tus correcciones se aplican igual.",
  },
  {
    title: "Licencia abierta",
    body: "Los textos de las guías se publican bajo CC BY-NC-SA 4.0: estudiantes y asociaciones pueden compartirlos y adaptarlos sin fines comerciales citando la autoría. Al proponer cambios aceptas esa licencia.",
  },
  {
    title: "Sin pagos por empresa",
    body: "Los sueldos se dan por nivel y de estudios con nombre, nunca por firma. No publicamos rankings pagados ni contenido patrocinado.",
  },
  {
    title: "España primero",
    body: "Hablamos del camino real en España: procesos, titulaciones, fechas y sueldos de aquí. Lo de otros países solo como contraste y dicho como tal.",
  },
];

const STEPS = [
  {
    title: "Elige una página",
    body: "Abre la guía de tu industria y localiza lo que sepas de primera mano: acceso, proceso, día a día, sueldos.",
  },
  {
    title: "Envíalo en el formulario",
    body: "Cuéntanos qué está desfasado, incompleto o mal, y con qué fuente se corrige, o registra un club, un evento o una consulta.",
  },
  {
    title: "Lo contrastamos",
    body: "Comprobamos la fuente y, si nos dejaste correo, te respondemos. Si el cambio es tuyo, te mencionamos como revisor/a; si prefieres, lo aplicamos nosotros y tú das el visto bueno.",
  },
  {
    title: "Queda a tu nombre",
    body: "La página muestra quién la revisó y cuándo, y fija la próxima revisión para que la información no envejezca.",
  },
];

export default async function ContribuirPage({
  searchParams,
}: {
  searchParams?: Promise<{ tipo?: string | string[] }>;
}) {
  const params = searchParams ? await searchParams : {};
  const initialKind = resolveSubmissionKind(params.tipo);
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "";

  return (
    <>
      <Page wide>
        <PageHeader
          trail={[{ href: ROUTES.community, label: "Comunidad" }]}
          title="Contribuir a Path"
          lead="Path es una guía gratuita para quienes empiezan su carrera en España. Puedes proponer correcciones con fuente, registrar una asociación universitaria, anunciar un evento o consultar sobre patrocinio directamente desde esta página."
          actions={
            <>
              <ButtonLink href="#enviar-contribucion" variant="primary" arrow>
                Enviar una propuesta
              </ButtonLink>
              {contactEmail ? (
                <ButtonLink
                  href={`mailto:${contactEmail}?subject=${encodeURIComponent("Contribuir a Path")}`}
                  variant="secondary"
                >
                  Escribir por correo
                </ButtonLink>
              ) : null}
            </>
          }
        />

        <div className={styles.page}>
          <section
            id="enviar-contribucion"
            aria-labelledby="formulario-titulo"
            className={styles.section}
          >
            <Heading level="h2" as="h2" id="formulario-titulo">
              Formulario de envíos
            </Heading>
            <SubmissionForm
              key={initialKind}
              initialKind={initialKind}
              contactEmail={contactEmail || undefined}
            />
          </section>

          <section aria-labelledby="que-pedimos" className={styles.section}>
            <Heading level="h2" as="h2" id="que-pedimos">
              Qué pedimos
            </Heading>
            <ul className={styles.asks}>
              {ASKS.map((a) => (
                <li key={a.title} className={styles.ask}>
                  <h3 className={styles.askTitle}>{a.title}</h3>
                  <p className={styles.askBody}>{a.body}</p>
                </li>
              ))}
            </ul>
          </section>

          <div className={styles.split}>
            <section aria-labelledby="como-funciona" className={styles.how}>
              <Heading level="h2" as="h2" id="como-funciona">
                Cómo funciona
              </Heading>
              <Timeline steps={STEPS.map((s) => ({ title: s.title, content: s.body }))} />
              <Text>
                Usa el <a href="#enviar-contribucion">formulario de esta página</a> para enviarnos
                tu corrección, asociación o evento.
                {contactEmail ? (
                  <>
                    {" "}
                    Si lo prefieres, también puedes escribirnos a{" "}
                    <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
                  </>
                ) : null}
              </Text>
            </section>

            <div className={styles.side}>
              <section aria-labelledby="que-recibes" className={styles.reward}>
                <Heading level="h3" as="h2" id="que-recibes">
                  Qué recibes
                </Heading>
                <Text>
                  Crédito visible en cada página que revises, con tu nombre y la fecha, y la
                  posibilidad de enlazar tu perfil profesional si quieres. No hay pago: es un
                  proyecto sin ingresos, y preferimos decirlo claro.
                </Text>
              </section>
              <Callout tone="info" title="Mentoría">
                Si más adelante ofreces contacto con estudiantes, será solo con personas de 18 años
                o más y siempre voluntario. Todavía no está abierto.
              </Callout>
            </div>
          </div>
        </div>
      </Page>
      <NextStepBand actions={[NEXT_STEP_ACTIONS.community]} />
    </>
  );
}
