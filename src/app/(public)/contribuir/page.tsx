import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import {
  ButtonLink,
  Callout,
  Heading,
  Page,
  PageHeader,
  ROUTES,
  Text,
  Timeline,
} from "@/components/ui";
import { Icon, type IconName } from "@/components/icons";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import styles from "./contribuir.module.css";

export const metadata: Metadata = {
  title: "Contribuir como profesional",
  description:
    "Si trabajas en una de las industrias que cubrimos, puedes revisar una guía o proponer una fuente. Qué pedimos, cómo es el proceso y qué recibes.",
};

const ASKS: readonly { icon: IconName; title: string; body: string }[] = [
  {
    icon: "link",
    title: "Fuentes verificables",
    body: "Cada dato de una guía cita una fuente en su ficha: web oficial, estudio con nombre o normativa. Si una cifra sale de tu experiencia, la anotamos como tal y no como dato.",
  },
  {
    icon: "pen",
    title: "Tu nombre y fecha en la página",
    body: "Una revisión queda registrada con tu nombre (o el que prefieras) y la fecha. Si prefieres no figurar, también vale: tus correcciones se aplican igual.",
  },
  {
    icon: "copy",
    title: "Licencia abierta",
    body: "Los textos de las guías se publican bajo CC BY-NC-SA 4.0: estudiantes y asociaciones pueden compartirlos y adaptarlos sin fines comerciales citando la autoría. Al proponer cambios aceptas esa licencia.",
  },
  {
    icon: "euro",
    title: "Sin pagos por empresa",
    body: "Los sueldos se dan por nivel y de estudios con nombre, nunca por firma. No publicamos rankings pagados ni contenido patrocinado.",
  },
  {
    icon: "pin",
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
    title: "Escríbenos",
    body: "Cuéntanos qué está desfasado, incompleto o mal, y con qué fuente se corrige, o envíanos un enlace que deberíamos citar.",
  },
  {
    title: "Lo contrastamos",
    body: "Comprobamos la fuente y te respondemos por correo. Si el cambio es tuyo, te mencionamos como revisor/a; si prefieres, lo aplicamos nosotros y tú das el visto bueno.",
  },
  {
    title: "Queda a tu nombre",
    body: "La página muestra quién la revisó y cuándo, y fija la próxima revisión para que la información no envejezca.",
  },
];

export default function ContribuirPage() {
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "";

  return (
    <Page wide>
      <Breadcrumbs
        items={[
          { href: ROUTES.home, label: "Inicio" },
          { href: ROUTES.community, label: "Comunidad" },
          { href: ROUTES.contribute, label: "Contribuir" },
        ]}
      />
      <PageHeader
        aside={<Scene kind="contribute" />}
        size="tool"
        eyebrow="Comunidad"
        title="Contribuir a Path"
        lead="Path es una guía gratuita para quienes empiezan su carrera en España. Las páginas las ha escrito una persona con fuentes públicas, pero nadie que trabaje en esas industrias las ha revisado todavía. Si eres tú, tu criterio vale más que cualquier búsqueda."
        actions={
          contactEmail ? (
            <>
              <ButtonLink
                href={`mailto:${contactEmail}?subject=${encodeURIComponent("Revisar una página en Path")}`}
                variant="accent"
                arrow
              >
                Revisar una página
              </ButtonLink>
              <ButtonLink
                href={`mailto:${contactEmail}?subject=${encodeURIComponent("Proponer una fuente en Path")}`}
                variant="secondary"
              >
                Proponer una fuente
              </ButtonLink>
            </>
          ) : undefined
        }
      />

      <section aria-labelledby="que-pedimos" className={styles.section}>
        <Heading level="h2" as="h2" id="que-pedimos">
          Qué pedimos
        </Heading>
        <ul className={styles.asks}>
          {ASKS.map((a) => (
            <li key={a.title} className={styles.ask}>
              <span className={styles.askIcon}>
                <Icon name={a.icon} size={20} />
              </span>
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
          <Timeline
            steps={STEPS.map((s, i) => ({
              label: `Paso ${i + 1}`,
              title: s.title,
              content: s.body,
            }))}
          />
          <Text>
            {contactEmail ? (
              <>
                Escríbenos a <a href={`mailto:${contactEmail}`}>{contactEmail}</a> indicando la
                página que quieres revisar o la fuente que propones.
              </>
            ) : (
              "Escríbenos desde la página de contacto que publicaremos en el lanzamiento."
            )}
          </Text>
        </section>

        <div className={styles.side}>
          <section aria-labelledby="que-recibes" className={styles.reward}>
            <Heading level="h3" as="h2" id="que-recibes">
              Qué recibes
            </Heading>
            <Text>
              Crédito visible en cada página que revises, con tu nombre y la fecha, y la posibilidad
              de enlazar tu perfil profesional si quieres. No hay pago: es un proyecto sin ingresos,
              y preferimos decirlo claro.
            </Text>
          </section>
          <Callout tone="info" title="Mentoría">
            Si más adelante ofreces contacto con estudiantes, será solo con personas de 18 años o
            más y siempre voluntario. Todavía no está abierto.
          </Callout>
        </div>
      </div>
    </Page>
  );
}
