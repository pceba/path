import type { Metadata } from "next";
import Link from "next/link";
import { Scene } from "@/components/art/Scene";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import { EmptyState, Page, PageHeader, ROUTES, Tag, formatDate } from "@/components/ui";
import { INDUSTRIES, type IndustrySlug } from "../../../../../content/catalog";
import { CLUBS } from "../../../../../content/comunidad/clubs";
import styles from "./asociaciones.module.css";

export const metadata: Metadata = {
  title: "Asociaciones y clubes universitarios",
  description:
    "Kit gratuito para asociaciones universitarias en España y directorio verificado de clubes por industria.",
};

const CRUMBS = [
  { href: ROUTES.home, label: "Inicio" },
  { href: ROUTES.community, label: "Comunidad" },
  { href: ROUTES.associations, label: "Asociaciones" },
];

type ToolkitCard = {
  number: string;
  title: string;
  body: string;
  code?: string;
  linkHref?: string;
  linkLabel?: string;
};

const TOOLKIT_ITEMS: readonly ToolkitCard[] = [
  {
    number: "01",
    title: "Página permanente del club",
    body: "Sobrevive al cambio de junta cada curso, con enlace oficial verificado, descripción breve y actividades abiertas.",
  },
  {
    number: "02",
    title: "Enlace corto sin rastreo",
    body: "Un enlace propio con recuento agregado en servidor para medir vuestras sesiones sin cookies ni perfilado.",
    code: "pathcareers.app/c/tu-club",
  },
  {
    number: "03",
    title: "Guion de Noche de Casos",
    body: "Estructura probada de 90 minutos para organizar un taller de casos o revisión de CV en campus sin material de pago.",
    linkHref: "#guion-noche-de-casos",
    linkLabel: "Ver el guion de 90 minutos",
  },
  {
    number: "04",
    title: "Radar de eventos y Reto Path",
    body: "Vuestras jornadas abiertas aparecen en el calendario con .ics, y podéis co-organizar una edición de Reto Path en vuestro campus.",
    linkHref: ROUTES.retoPath,
    linkLabel: "Conocer Reto Path",
  },
];

type SessionBlock = {
  time: string;
  title: string;
  description: string;
  linkHref?: string;
  linkLabel?: string;
};

const CASE_NIGHT_BLOCKS: readonly SessionBlock[] = [
  {
    time: "0-15 min",
    title: "Introducción y estructura",
    description:
      "Explicad qué evalúa una entrevista de caso (estructura ordenada, números sin prisa y recomendación final) y cómo funciona el simulador paso a paso.",
  },
  {
    time: "15-55 min",
    title: "Caso por parejas con el simulador sin IA de Path",
    description:
      "Cada pareja abre el ejercicio guiado en el móvil o portátil: una persona modera leyendo las pistas y la otra resuelve en voz alta. A mitad de bloque se intercambian los papeles.",
    linkHref: "/industrias/consultoria/ejercicio",
    linkLabel: "Abrir el ejercicio guiado de consultoría",
  },
  {
    time: "55-75 min",
    title: "Puesta en común con rúbrica",
    description:
      "Dos personas voluntarias resumen su planteamiento en dos minutos. El grupo revisa cuatro puntos: árbol sin solapamientos, supuestos explícitos, cálculo limpio y cierre en 30 segundos.",
  },
  {
    time: "75-90 min",
    title: "Preguntas y próximos pasos",
    description:
      "Turno abierto de dudas sobre plazos reales en España, guías por industria y el enlace corto del club para seguir practicando en casa.",
    linkHref: ROUTES.calendar,
    linkLabel: "Consultar plazos en el calendario",
  },
];

const INDUSTRY_TITLES = new Map<IndustrySlug, string>(
  INDUSTRIES.map((industry) => [industry.slug, industry.title]),
);

function buildMailtoHref(email: string): string {
  const subject = encodeURIComponent("Asociación en Path");
  const body = encodeURIComponent(
    [
      "Hola,",
      "",
      "Queremos registrar nuestra asociación en Path:",
      "- Nombre del club:",
      "- Universidad y ciudad:",
      "- Web o perfil oficial:",
      "- Industrias de interés:",
      "- Persona de contacto:",
    ].join("\n"),
  );
  return `mailto:${email}?subject=${subject}&body=${body}`;
}

export default function PageAsociaciones() {
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  const mailtoHref = contactEmail ? buildMailtoHref(contactEmail) : null;

  return (
    <Page wide>
      <Breadcrumbs items={CRUMBS} />
      <PageHeader
        aside={<Scene kind="community" />}
        eyebrow="Comunidad"
        title="Asociaciones y clubes universitarios"
        lead="Kit gratuito para juntas directivas en España y directorio verificado de clubes que organizan sesiones abiertas para entrar en cada industria."
      />

      <div className={styles.stack}>
        <section className={styles.section} aria-labelledby="kit-asociaciones">
          <div className={styles.sectionHead}>
            <h2 id="kit-asociaciones" className={styles.sectionTitle}>
              Kit gratuito para asociaciones
            </h2>
            <p className={styles.sectionLead}>
              Todo lo que necesita un club universitario para durar más allá de una junta y ofrecer
              sesiones útiles desde el primer mes. Sin coste ni patrocinios encubiertos.
            </p>
          </div>
          <ol className={styles.kitGrid}>
            {TOOLKIT_ITEMS.map((item) => (
              <li key={item.number} className={styles.kitCard}>
                <span className={styles.kitIndex}>{item.number}</span>
                <h3 className={styles.kitTitle}>{item.title}</h3>
                <p className={styles.kitBody}>
                  {item.body}
                  {item.code ? (
                    <>
                      {" "}
                      <code className={styles.inlineCode}>{item.code}</code>
                    </>
                  ) : null}
                </p>
                {item.linkHref && item.linkLabel ? (
                  <Link className={styles.clubLink} href={item.linkHref}>
                    {item.linkLabel}
                  </Link>
                ) : null}
              </li>
            ))}
          </ol>
        </section>

        <section
          id="guion-noche-de-casos"
          className={styles.section}
          aria-labelledby="titulo-guion"
        >
          <div className={styles.sectionHead}>
            <h2 id="titulo-guion" className={styles.sectionTitle}>
              Guion práctico: cómo organizar una Noche de Casos en 90 minutos
            </h2>
            <p className={styles.sectionLead}>
              Pensado para un aula universitaria con cualquier tamaño de grupo. No requiere ponentes
              externos ni cuentas de pago: basta con parejas, reloj visible y el simulador sin IA.
            </p>
          </div>

          <ol className={styles.timeline}>
            {CASE_NIGHT_BLOCKS.map((block) => (
              <li key={block.time} className={styles.timelineStep}>
                <span className={styles.stepTime}>{block.time}</span>
                <div className={styles.stepContent}>
                  <h3 className={styles.stepTitle}>{block.title}</h3>
                  <p className={styles.stepDesc}>{block.description}</p>
                  {block.linkHref && block.linkLabel ? (
                    <Link className={styles.clubLink} href={block.linkHref}>
                      {block.linkLabel}
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>

          <div className={styles.detailsGroup}>
            <details className={styles.details}>
              <summary className={styles.summary}>
                Checklist previo para la junta (15 minutos antes de empezar)
              </summary>
              <div className={styles.detailsBody}>
                <ul className={styles.detailsList}>
                  <li>
                    Proyectad el enlace directo al ejercicio de consultoría o compartid vuestro
                    enlace corto al entrar al aula.
                  </li>
                  <li>
                    Pedid papel y bolígrafo a quien asiste: en entrevistas reales los cálculos y
                    árboles se hacen a mano, no en teclado.
                  </li>
                  <li>
                    Emparejad a personas de distintos cursos cuando sea posible para equilibrar el
                    ritmo durante la práctica.
                  </li>
                  <li>
                    Usad un cronómetro visible para respetar el corte a los 20 y 40 minutos del
                    bloque central.
                  </li>
                </ul>
              </div>
            </details>

            <details className={styles.details}>
              <summary className={styles.summary}>
                Rúbrica rápida para la puesta en común (55-75 min)
              </summary>
              <div className={styles.detailsBody}>
                <ul className={styles.detailsList}>
                  <li>
                    Estructura: divide el problema en ramas claras antes de empezar a multiplicar.
                  </li>
                  <li>
                    Supuestos: dice en voz alta qué cifra estima y por qué resulta razonable para
                    España.
                  </li>
                  <li>
                    Orden numérico: redondea con criterio y comprueba si el resultado final tiene
                    sentido.
                  </li>
                  <li>
                    Recomendación: responde a la pregunta inicial en 30 segundos, sin dar rodeos.
                  </li>
                </ul>
              </div>
            </details>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="directorio-verificado">
          <div className={styles.sectionHead}>
            <h2 id="directorio-verificado" className={styles.sectionTitle}>
              Directorio verificado
            </h2>
            <p className={styles.sectionLead}>
              Cada entrada enlaza únicamente a la web o perfil oficial activo del club, exige
              pertenencia abierta al alumnado y se revisa de forma anual.
            </p>
          </div>

          {CLUBS.length > 0 ? (
            <ul className={styles.clubsGrid}>
              {CLUBS.map((club) => (
                <li key={club.slug} className={styles.clubCard}>
                  <h3 className={styles.kitTitle}>{club.name}</h3>
                  <p className={styles.clubMeta}>
                    {club.university}, {club.city}
                  </p>
                  <p className={styles.kitBody}>{club.summary}</p>
                  <div className={styles.clubTags}>
                    {club.industries.map((slug) => (
                      <Tag key={slug}>{INDUSTRY_TITLES.get(slug) ?? slug}</Tag>
                    ))}
                  </div>
                  <p className={styles.clubMeta}>Verificado el {formatDate(club.verifiedAt)}</p>
                  <a
                    className={styles.clubLink}
                    href={club.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Web oficial del club
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Estamos verificando las primeras asociaciones para el lanzamiento de 2027"
              headingLevel="h3"
            >
              Publicaremos aquí cada club tras comprobar su web o perfil oficial, confirmar que la
              entrada está abierta al alumnado y fijar su fecha de revisión anual.
            </EmptyState>
          )}

          <p className={styles.rulesNote}>
            Criterios de inclusión: asociación o comunidad estudiantil en España, enlace oficial
            comprobable, acceso abierto a estudiantes y revisión cada 12 meses.
          </p>
        </section>

        <section
          id="registrar-asociacion"
          className={`inverse ${styles.ctaBand}`}
          aria-labelledby="titulo-registro"
        >
          <div className={styles.ctaHead}>
            <p className={styles.ctaEyebrow}>Convocatoria abierta</p>
            <h2 id="titulo-registro" className={styles.ctaTitle}>
              Registra tu asociación
            </h2>
            <p className={styles.ctaBody}>
              Si formas parte de la junta de un club universitario en España, envíanos el nombre del
              club, la universidad, el enlace oficial y las industrias que trabajáis para incluirlo
              en el directorio y preparar vuestro kit gratuito.
            </p>
          </div>
          <div className={styles.ctaActions}>
            {mailtoHref ? (
              <>
                <a className={styles.ctaButton} href={mailtoHref}>
                  Solicitar alta por correo
                </a>
                <Link className={styles.ctaSecondary} href={ROUTES.contribute}>
                  Proponer mediante guía de contribución
                </Link>
              </>
            ) : (
              <Link className={styles.ctaButton} href={ROUTES.contribute}>
                Proponer asociación en Contribuir
              </Link>
            )}
          </div>
        </section>
      </div>
    </Page>
  );
}
