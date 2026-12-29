import type { Metadata } from "next";
import Link from "next/link";
import { Scene } from "@/components/art/Scene";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import { Page, PageHeader, ROUTES, Tag } from "@/components/ui";
import styles from "./reto-path.module.css";

export const metadata: Metadata = {
  title: "Reto Path",
  description:
    "Competiciones de casos organizadas junto a clubes universitarios en España: formato, reglas transparentes y cómo participar o co-organizar una edición.",
};

const CRUMBS = [
  { href: ROUTES.home, label: "Inicio" },
  { href: ROUTES.community, label: "Comunidad" },
  { href: ROUTES.retoPath, label: "Reto Path" },
];

type PhaseItem = {
  step: string;
  title: string;
  body: string;
};

const FORMAT_PHASES: readonly PhaseItem[] = [
  {
    step: "01",
    title: "Enunciado realista con datos en España",
    body: "Equipos de 2 a 4 estudiantes reciben un caso de negocio, finanzas o tecnología con tablas reales de mercado y preguntas cerradas para preparar en 72 horas.",
  },
  {
    step: "02",
    title: "Rúbrica pública desde el primer minuto",
    body: "Todos los equipos conocen los cuatro criterios antes de empezar: estructura sin solapamientos, rigor numérico, sensibilidad a riesgos y recomendación ejecutable.",
  },
  {
    step: "03",
    title: "Presentación final y preguntas del jurado",
    body: "Los equipos finalistas exponen su recomendación en 10 minutos ante el club anfitrión y profesionales invitados, con 5 minutos de preguntas y devolución concreta.",
  },
  {
    step: "04",
    title: "Material abierto tras el cierre",
    body: "Acabada la edición, publicamos el enunciado y una guía de resolución para que cualquier estudiante de España pueda practicar sin haber asistido.",
  },
];

const RULES: readonly string[] = [
  "Gratis para el alumnado: nunca cobramos matrícula ni exigimos pagar cursos previos para participar.",
  "Inscripción exclusivamente a través del club universitario colaborador que co-organiza cada edición.",
  "Acceso abierto a cualquier universidad o grado dentro del cupo anunciado por el club anfitrión.",
  "Ninguna firma colaboradora recibe CVs ni datos personales de los participantes sin consentimiento directo del estudiante.",
  "Criterio editorial independiente: participar como colaborador en un reto nunca compra menciones en las guías ni en el ranking de Mi encaje.",
];

function buildMailtoHref(email: string, subjectText: string, lines: string[]): string {
  return `mailto:${email}?subject=${encodeURIComponent(subjectText)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

export default function PageRetoPath() {
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  const clubMailto = contactEmail
    ? buildMailtoHref(contactEmail, "Co-organizar un Reto Path", [
        "Hola,",
        "",
        "Representamos a un club universitario en España y nos gustaría co-organizar una edición de Reto Path:",
        "- Nombre del club y universidad:",
        "- Ciudad y fechas aproximadas:",
        "- Industria principal del caso (consultoría, banca, tecnología, otra):",
        "- Número estimado de equipos:",
        "- Persona de contacto:",
      ])
    : null;

  const firmMailto = contactEmail
    ? buildMailtoHref(contactEmail, "Colaborar como firma en Reto Path", [
        "Hola,",
        "",
        "Nos gustaría conocer las condiciones para proponer un caso o participar en el jurado de un Reto Path (sujeto a /legal/patrocinio):",
        "- Firma / organización:",
        "- Industria:",
        "- Ciudad o formato preferido:",
        "- Persona de contacto:",
      ])
    : null;

  return (
    <Page wide>
      <Breadcrumbs items={CRUMBS} />

      <div className={styles.wrap}>
        <PageHeader
          aside={<Scene kind="exercises" />}
          size="page"
          eyebrow="Comunidad"
          title="Reto Path"
          lead="Competiciones universitarias de casos co-organizadas con asociaciones de estudiantes en España. Sin cuotas, con rúbrica pública y con material abierto al finalizar."
        />

        <section className={styles.section} aria-labelledby="formato-reto">
          <div className={styles.sectionHead}>
            <h2 id="formato-reto" className={styles.sectionTitle}>
              Cómo funciona una edición
            </h2>
            <p className={styles.sectionLead}>
              Diseñado para entrenar criterio analítico real en equipo, no presentaciones vacías.
            </p>
          </div>
          <ol className={styles.phaseGrid}>
            {FORMAT_PHASES.map((phase) => (
              <li key={phase.step} className={styles.card}>
                <span className={styles.stepNum}>{phase.step}</span>
                <h3 className={styles.cardTitle}>{phase.title}</h3>
                <p className={styles.cardBody}>{phase.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.section} aria-labelledby="reglas-reto">
          <div className={styles.sectionHead}>
            <h2 id="reglas-reto" className={styles.sectionTitle}>
              Reglas transparentes
            </h2>
            <p className={styles.sectionLead}>
              Cinco condiciones fijas en todas las ediciones de Reto Path.
            </p>
          </div>
          <ul className={styles.rulesList}>
            {RULES.map((rule) => (
              <li key={rule} className={styles.ruleItem}>
                {rule}
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.twoCol} aria-label="Cómo participar y co-organizar">
          <article className={styles.panel}>
            <Tag tone="accent">Para estudiantes</Tag>
            <h2 className={styles.panelTitle}>Participa a través de un club colaborador</h2>
            <p className={styles.cardBody}>
              Las inscripciones se abren siempre desde los clubes universitarios colaboradores y se
              anuncian en nuestro radar de eventos con descarga directa en .ics. Mientras llega la
              próxima convocatoria, puedes entrenar en casa con el gimnasio sin IA.
            </p>
            <div className={styles.actions}>
              <Link href={ROUTES.associations} className={styles.primaryLink}>
                Ver directorio de asociaciones
              </Link>
              <Link href={ROUTES.events} className={styles.secondaryLink}>
                Consultar radar de eventos
              </Link>
              <Link href={ROUTES.exercises} className={styles.secondaryLink}>
                Practicar Exhibit Drill
              </Link>
            </div>
          </article>

          <article className={styles.panel}>
            <Tag tone="neutral">Para juntas de clubes</Tag>
            <h2 className={styles.panelTitle}>Co-organiza una edición en tu campus</h2>
            <p className={styles.cardBody}>
              El club aporta el espacio, la convocatoria local y la coordinación de equipos; Path
              aporta el caso base, la rúbrica, la difusión en el calendario y un enlace corto propio
              para medir el alcance sin cookies.
            </p>
            <div className={styles.actions}>
              {clubMailto ? (
                <a href={clubMailto} className={styles.primaryLink}>
                  Proponer edición por correo
                </a>
              ) : (
                <Link href={ROUTES.contribute} className={styles.primaryLink}>
                  Proponer edición en Contribuir
                </Link>
              )}
              <Link
                href={`${ROUTES.associations}#guion-noche-de-casos`}
                className={styles.secondaryLink}
              >
                Ver guion de Noche de Casos
              </Link>
            </div>
          </article>
        </section>

        <aside className={styles.sponsorBox} aria-labelledby="colaboracion-firmas">
          <div className={styles.sponsorHead}>
            <div className={styles.sponsorTags}>
              <Tag tone="muted">Colaboración etiquetada</Tag>
              <Tag tone="neutral">Separación editorial</Tag>
            </div>
            <h2 id="colaboracion-firmas" className={styles.panelTitle}>
              ¿Representas a una firma interesada en proponer un caso o participar en el jurado?
            </h2>
            <p className={styles.cardBody}>
              A partir de la temporada 2027-2028 abriremos ediciones co-patrocinadas con firmas que
              quieran aportar un reto técnico real y jurado profesional junto a un club asociado.
              Toda colaboración aparece etiquetada de forma visible, no entrega datos ni CVs de
              estudiantes y nunca toca nuestras guías editoriales.
            </p>
          </div>
          <div className={styles.actions}>
            <Link href={ROUTES.sponsorship} className={styles.secondaryLink}>
              Leer política de patrocinio
            </Link>
            <Link href={ROUTES.forCompanies} className={styles.secondaryLink}>
              Información para empresas
            </Link>
            {firmMailto ? (
              <a href={firmMailto} className={styles.secondaryLink}>
                Escribir al equipo
              </a>
            ) : null}
          </div>
        </aside>
      </div>
    </Page>
  );
}
