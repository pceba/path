import type { Metadata } from "next";
import Link from "next/link";
import { CvTemplates } from "@/components/cv/CvTemplates";
import { ErrorReportLink } from "@/components/guide/ErrorReportLink";
import { GuideToc } from "@/components/guide/GuideToc";
import { ReadingProgress } from "@/components/guide/ReadingProgress";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { JsonLd } from "@/components/seo/JsonLd";
import { ButtonLink } from "@/components/ui/Button";
import { Callout } from "@/components/ui/Callout";
import { Colophon } from "@/components/ui/Colophon";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/components/ui/site-data";
import { formatDate, ReviewedBy } from "@/components/ui/Sources";
import { Tag } from "@/components/ui/Tag";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import { articleJsonLd, breadcrumbJsonLd, canonicalUrl } from "@/lib/seo/structured-data";
import { withIndustry } from "@/components/industries/hub/tools";
import { resolveIndustryMeta, type IndustrySlug } from "../../../../../content/catalog-meta";
import styles from "./cv.module.css";

const REVIEWED_AT = "2026-12-04";
const NEXT_REVIEW = "2027-06-04";

const DESCRIPTION =
  "Guía práctica de CV y carta de presentación para estudiantes y recién graduados en España: reglas clave, ejemplos antes y después, diferencias por sector y tres plantillas listas para copiar o descargar.";

export const metadata: Metadata = {
  title: "CV y carta",
  description: DESCRIPTION,
  alternates: { canonical: canonicalUrl(ROUTES.cvBlock) },
};

const TOC = [
  { id: "en-30-segundos", title: "En 30 segundos" },
  { id: "antes-y-despues", title: "Antes y después" },
  { id: "que-cambia-segun-el-sector", title: "Qué cambia según el sector" },
  { id: "espana-frente-a-londres", title: "España frente a Londres" },
  { id: "plantillas", title: "Plantillas listas para usar" },
] as const;

const QUICK_RULES = [
  {
    number: "1",
    title: "Una sola página",
    text: "Si estás en grado, máster o tienes menos de dos años de experiencia, tu CV debe caber en una cara. Prioriza lo más reciente y relevante para el puesto y recorta el resto.",
  },
  {
    number: "2",
    title: "Orden cronológico inverso",
    text: "Pon lo más reciente arriba dentro de cada bloque. En el primer barrido visual, tu formación principal y tu experiencia más cercana deben aparecer en la mitad superior.",
  },
  {
    number: "3",
    title: "Logros con verbo y medida",
    text: "Evita copiar listas de tareas genéricas. Empieza cada viñeta por lo que hiciste tú, qué herramienta o método aplicaste y qué resultado o escala dejaste atrás.",
  },
  {
    number: "4",
    title: "Formato limpio para filtros automáticos (ATS)",
    text: "Usa una sola columna, tipografía estándar y sin tablas complejas ni barras de porcentaje. Exporta siempre en PDF con texto seleccionable para que el filtro automático lo lea sin errores.",
  },
] as const;

const BEFORE_AFTER = [
  {
    context: "Prácticas o beca de verano",
    before:
      "Apoyo al departamento financiero en tareas administrativas, actualización de hojas de cálculo y preparación de presentaciones para reuniones.",
    after:
      "Automaticé en Excel y SQL el informe semanal de seguimiento de 15 líneas de producto, reduciendo el tiempo de preparación de 4 horas a 45 minutos.",
    why: "Cambia tareas difusas por un entregable concreto, herramientas reales y un ahorro de tiempo verificable.",
  },
  {
    context: "Asociación o proyecto universitario",
    before:
      "Miembro activo de la asociación de estudiantes. Participé en la organización de eventos y ayudé con la comunicación en redes sociales.",
    after:
      "Coordiné un equipo de 4 estudiantes para organizar 3 talleres prácticos con 120 asistentes y cerré la colaboración de 5 ponentes externos.",
    why: "Demuestra iniciativa, coordinación de personas y escala real sin exagerar el cargo.",
  },
  {
    context: "Trabajo a tiempo parcial o TFG",
    before:
      "Trabajo de fin de semana en hostelería atendiendo a clientes. Trabajo de fin de grado sobre análisis de datos en el sector energético.",
    after:
      "Gestioné turnos y cierre de caja de un equipo de 4 personas en picos de 200 pedidos diarios. En mi TFG entrené un modelo en Python sobre demanda eléctrica pública (error medio del 7 %).",
    why: "Convierte un empleo parcial en prueba de fiabilidad bajo presión y concreta el TFG en método y resultado.",
  },
] as const;

const SECTOR_DIFFERENCES: readonly {
  sector: string;
  focus: string;
  href: string;
  linkLabel: string;
  slugs: readonly IndustrySlug[];
  points: readonly string[];
}[] = [
  {
    sector: "Consultoría estratégica y de gestión",
    focus: "Estructura, impacto y liderazgo",
    href: "/industrias/consultoria/proceso",
    linkLabel: "Ver proceso de Consultoría",
    slugs: ["consultoria"],
    points: [
      "Formato muy limpio de una página donde cada bloque se escanea en segundos.",
      "Logros cuantificados que prueben capacidad analítica, iniciativa y trabajo en equipo.",
      "Coherencia entre formación, actividades extracurriculares y motivo por el que aplicas.",
    ],
  },
  {
    sector: "Banca de inversión y private equity",
    focus: "Precisión numérica y foco financiero",
    href: "/industrias/banca-de-inversion/proceso",
    linkLabel: "Ver proceso de Banca de inversión",
    slugs: ["banca-de-inversion", "private-equity"],
    points: [
      "Cero erratas de alineación, fechas o formato: el propio CV actúa como muestra de rigor.",
      "Señales verificables de interés financiero: prácticas previas, club de inversión, cursos o modelos propios.",
      "Fechas exactas de graduación y disponibilidad de incorporación claras desde el primer vistazo.",
    ],
  },
  {
    sector: "Big Law",
    focus: "Expediente, idiomas y redacción exacta",
    href: "/industrias/big-law/proceso",
    linkLabel: "Ver proceso de Big Law",
    slugs: ["big-law"],
    points: [
      "Formación jurídica detallada, nota media cuando suma y mención al máster de acceso si corresponde.",
      "Idiomas acreditados con nivel real (especialmente inglés jurídico o C1) y estancias internacionales.",
      "Moot courts, clínica jurídica, debates o publicaciones redactados con precisión y sin adornos.",
    ],
  },
  {
    sector: "Data science e inteligencia artificial",
    focus: "Proyectos reproducibles y herramientas reales",
    href: "/industrias/inteligencia-artificial/proceso",
    linkLabel: "Ver proceso de Inteligencia artificial",
    slugs: ["data-science", "inteligencia-artificial"],
    points: [
      "Enlaces directos a proyectos propios, GitHub o notebooks limpios con documentación clara.",
      "Herramientas separadas con honestidad (Python, SQL, librerías de datos o ML, control de versiones).",
      "Cada proyecto explica qué problema resolvía, con qué datos trabajaste y cómo mediste si funcionaba.",
    ],
  },
];

const SPAIN_VS_LONDON = [
  {
    topic: "Foto",
    spain:
      "En España todavía se ve en algunos procesos locales, aunque cada vez menos grandes firmas la esperan. Si no te la piden expresamente, puedes prescindir de ella sin problema.",
    london:
      "No pongas foto. En Reino Unido, Estados Unidos y procesos internacionales suele desaconsejarse o provocar descarte automático por políticas de selección neutral.",
  },
  {
    topic: "Fecha de nacimiento y datos personales",
    spain:
      "Solo hacen falta ciudad, teléfono, correo y enlace a LinkedIn o GitHub si aporta valor. Edad, estado civil o dirección postal completa ocupan espacio sin sumar.",
    london:
      "Omite siempre fecha de nacimiento, nacionalidad (salvo permiso de trabajo si lo pregunta el formulario) y estado civil.",
  },
  {
    topic: "Expediente académico (sobre 10 frente a 2:1 o First)",
    spain:
      "Indica la nota sobre 10 si refuerza tu candidatura (por ejemplo, 8,4 / 10) junto con matrículas o menciones relevantes.",
    london:
      "Mantén siempre tu escala española real (por ejemplo, 8.4 / 10) y añade contexto solo si es verificable (percentil oficial de promoción o equivalencia aproximada claramente etiquetada, nunca inventada).",
  },
  {
    topic: "Longitud estricta de 1 página",
    spain:
      "Una página es el estándar más práctico para estudiantes y recién graduados en procesos competitivos, dejando márgenes respirables.",
    london:
      "Una página estricta para prácticas y programas junior. Dos páginas solo encajan en trayectorias académicas de investigación o perfiles con varios años de experiencia.",
  },
  {
    topic: "Cuándo escribirlo en inglés",
    spain:
      "Si la oferta está en español y no solicita inglés para el CV, envíalo en español y acredita tu nivel de inglés con el marco MCER (B2, C1 o C2).",
    london:
      "Escríbelo en inglés siempre que la oferta esté en inglés, la firma opere en inglés o apliques a oficinas fuera de España. Cuida verbos en pasado para roles terminados y presente para los actuales.",
  },
] as const;

type Search = Promise<{ industria?: string | string[] }>;

export default async function CvGuidePage({ searchParams }: { searchParams: Search }) {
  const { industria } = await searchParams;
  const activeIndustry = resolveIndustryMeta(industria);
  const cvReviewHref = activeIndustry
    ? withIndustry(ROUTES.cvReview, activeIndustry.slug)
    : ROUTES.cvReview;
  const fitHref = activeIndustry ? withIndustry(ROUTES.fit, activeIndustry.slug) : ROUTES.fit;
  const hasMatchingSectorCard =
    activeIndustry !== undefined &&
    SECTOR_DIFFERENCES.some((item) => item.slugs.includes(activeIndustry.slug));

  return (
    <>
      <Page wide>
        <JsonLd
          data={breadcrumbJsonLd([
            { name: "Inicio", path: ROUTES.home },
            { name: "Preparación", path: ROUTES.prep },
            { name: "CV y carta", path: ROUTES.cvBlock },
          ])}
        />
        <JsonLd
          data={articleJsonLd({
            title: "Prepara tu CV y carta",
            description: DESCRIPTION,
            path: ROUTES.cvBlock,
            dateModified: REVIEWED_AT,
            sectionName: "Preparación",
          })}
        />
        <ReadingProgress />
        <PageHeader
          trail={[{ href: ROUTES.prep, label: "Preparación" }]}
          title="Prepara tu CV y carta"
          titleId="titulo"
          lead="Todo lo que necesitas para superar el primer filtro con claridad: qué poner, cómo reescribir logros con impacto, qué cambia por sector y tres plantillas listas para editar."
          actions={
            <>
              <ButtonLink href={cvReviewHref} variant="primary" arrow>
                Revisar CV con IA
              </ButtonLink>
              <ButtonLink href={fitHref} variant="secondary">
                Comprobar encaje
              </ButtonLink>
            </>
          }
        >
          <ul className={styles.facts}>
            <li>Experiencia y práctica</li>
            <li>3 plantillas listas para copiar o descargar</li>
            <li>
              Revisada el <time dateTime={REVIEWED_AT}>{formatDate(REVIEWED_AT)}</time>
            </li>
          </ul>
          {activeIndustry ? (
            <div className={styles.sectorBanner} role="region" aria-label="Sector activo">
              <Tag tone="accent">{activeIndustry.title}</Tag>
              <p className={styles.sectorBannerText}>
                Viendo la guía enfocada en <strong>{activeIndustry.title}</strong>. La revisión con
                IA y Encaje abrirán con este sector.
              </p>
              <div className={styles.sectorBannerLinks}>
                {hasMatchingSectorCard ? (
                  <a href="#que-cambia-segun-el-sector" className={styles.sectorBannerLink}>
                    Ver consejos de {activeIndustry.title}
                  </a>
                ) : null}
                <Link href={ROUTES.cvBlock} className={styles.sectorBannerClear}>
                  Quitar filtro de sector
                </Link>
              </div>
            </div>
          ) : null}
        </PageHeader>

        <div className={styles.layout}>
          <div className={styles.main}>
            <GuideToc items={[...TOC]} variant="compact" />

            <article id="guia-articulo" className={styles.article} aria-labelledby="titulo">
              <section aria-labelledby="en-30-segundos" className={styles.section}>
                <div className={styles.sectionHead}>
                  <div className={styles.sectionTitleRow}>
                    <h2 id="en-30-segundos" className={styles.sectionTitle}>
                      En 30 segundos
                    </h2>
                  </div>
                  <p className={styles.sectionLead}>
                    Convenciones habituales de lectura en procesos para estudiantes y perfiles
                    junior. No son requisitos oficiales de ninguna empresa concreta, sino reglas
                    prácticas que facilitan pasar el primer cribado.
                  </p>
                </div>

                <ol className={styles.rulesGrid}>
                  {QUICK_RULES.map((rule) => (
                    <li key={rule.number} className={styles.ruleItem}>
                      <span className={styles.ruleNumber} aria-hidden="true">
                        {rule.number}
                      </span>
                      <h3 className={styles.cardTitle}>{rule.title}</h3>
                      <p className={styles.cardText}>{rule.text}</p>
                    </li>
                  ))}
                </ol>
              </section>

              <section aria-labelledby="antes-y-despues" className={styles.section}>
                <div className={styles.sectionHead}>
                  <h2 id="antes-y-despues" className={styles.sectionTitle}>
                    Antes y después: cómo reescribir tus logros
                  </h2>
                  <p className={styles.sectionLead}>
                    La diferencia entre un CV plano y uno que consigue entrevista casi siempre está
                    en las viñetas. Aplica una fórmula directa: verbo de acción, contexto o
                    herramienta y resultado o escala real.
                  </p>
                </div>

                <div className={styles.examplesList}>
                  {BEFORE_AFTER.map((example) => (
                    <div key={example.context} className={styles.exampleRow}>
                      <div className={styles.exampleHead}>
                        <h3 className={styles.cardTitle}>{example.context}</h3>
                      </div>

                      <div className={styles.compareGrid}>
                        <div className={styles.beforeBox}>
                          <p className={styles.beforeLabel}>Antes (descripción genérica)</p>
                          <p className={styles.quoteText}>{example.before}</p>
                        </div>
                        <div className={styles.afterBox}>
                          <p className={styles.afterLabel}>Después (verbo y resultado)</p>
                          <p className={styles.quoteTextStrong}>{example.after}</p>
                        </div>
                      </div>

                      <p className={styles.whyNote}>
                        <strong>Por qué mejora:</strong> {example.why}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section aria-labelledby="que-cambia-segun-el-sector" className={styles.section}>
                <div className={styles.sectionHead}>
                  <h2 id="que-cambia-segun-el-sector" className={styles.sectionTitle}>
                    Qué cambia según el sector
                  </h2>
                  <p className={styles.sectionLead}>
                    La base de una página ordenada sirve para casi todas las candidaturas, pero el
                    peso de cada bloque varía. Según experiencia y práctica habitual, esto es lo que
                    conviene destacar primero en cada sector:
                  </p>
                </div>

                <ul className={styles.sectorGrid}>
                  {SECTOR_DIFFERENCES.map((item) => {
                    const active =
                      activeIndustry !== undefined && item.slugs.includes(activeIndustry.slug);
                    return (
                      <li
                        key={item.sector}
                        className={
                          active
                            ? `${styles.sectorItem} ${styles.sectorCardActive}`
                            : styles.sectorItem
                        }
                        data-active={active ? "true" : undefined}
                      >
                        <div className={styles.sectorHead}>
                          <div className={styles.sectorTitleRow}>
                            <h3 className={styles.cardTitle}>{item.sector}</h3>
                            {active ? (
                              <Tag tone="accent" variant="solid">
                                Tu sector
                              </Tag>
                            ) : null}
                          </div>
                          <p className={styles.sectorFocus}>{item.focus}</p>
                        </div>

                        <ul className={styles.bulletList}>
                          {item.points.map((point) => (
                            <li key={point}>{point}</li>
                          ))}
                        </ul>

                        <Link href={item.href} className={styles.sectorLink}>
                          <span>{item.linkLabel}</span>
                          <span aria-hidden="true">→</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section aria-labelledby="espana-frente-a-londres" className={styles.section}>
                <div className={styles.sectionHead}>
                  <h2 id="espana-frente-a-londres" className={styles.sectionTitle}>
                    España frente a Londres o procesos en inglés
                  </h2>
                  <p className={styles.sectionLead}>
                    Muchos estudiantes aplican a la vez a oficinas en Madrid o Barcelona y a
                    programas europeos o en Londres. Estas cinco diferencias evitan errores
                    evitables al adaptar tu versión.
                  </p>
                </div>

                <div className={styles.comparisonList}>
                  {SPAIN_VS_LONDON.map((row) => (
                    <div key={row.topic} className={styles.comparisonRow}>
                      <h3 className={styles.comparisonTopic}>{row.topic}</h3>
                      <div className={styles.comparisonCols}>
                        <div className={styles.comparisonCell}>
                          <p className={styles.colLabel}>En España</p>
                          <p className={styles.cardText}>{row.spain}</p>
                        </div>
                        <div className={styles.comparisonCell}>
                          <p className={styles.colLabel}>En Londres o procesos en inglés</p>
                          <p className={styles.cardText}>{row.london}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <Callout tone="info" title="Regla rápida si dudas">
                  <p>
                    Un CV de una sola página, sin foto, sin fecha de nacimiento y exportado en PDF
                    con texto seleccionable funciona bien tanto en España como en Londres. Si
                    necesitas mantener dos versiones, cambia solo el idioma y adapta los ejemplos al
                    sector.
                  </p>
                </Callout>
              </section>

              <section aria-labelledby="plantillas" className={styles.section}>
                <div className={styles.sectionHead}>
                  <h2 id="plantillas" className={styles.sectionTitle}>
                    Plantillas listas para copiar o descargar
                  </h2>
                  <p className={styles.sectionLead}>
                    Tres modelos en texto plano pensados para pegar directamente en Google Docs,
                    Word o LaTeX sin arrastrar estilos ocultos. Sustituye todos los corchetes por
                    tus datos reales antes de exportar a PDF.
                  </p>
                </div>

                <CvTemplates />
              </section>

              <Colophon flush>
                <ReviewedBy reviewer="founder" reviewedAt={REVIEWED_AT} nextReview={NEXT_REVIEW} />
                <ErrorReportLink pagePath={ROUTES.cvBlock} pageTitle="Preparación: CV y carta" />
              </Colophon>
            </article>
          </div>

          <aside className={styles.aside} aria-label="Índice">
            <GuideToc items={[...TOC]} variant="rail" />
          </aside>
        </div>
      </Page>
      <NextStepBand
        actions={[
          { ...NEXT_STEP_ACTIONS.cvReview, href: cvReviewHref },
          { ...NEXT_STEP_ACTIONS.fit, href: fitHref },
        ]}
      />
    </>
  );
}
