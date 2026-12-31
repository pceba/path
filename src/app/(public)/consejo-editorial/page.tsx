import type { Metadata } from "next";
import Link from "next/link";
import { Scene } from "@/components/art/Scene";
import { ErrorReportLink } from "@/components/guide/ErrorReportLink";
import { JsonLd } from "@/components/seo/JsonLd";
import { ButtonLink } from "@/components/ui/Button";
import { Callout } from "@/components/ui/Callout";
import { Colophon } from "@/components/ui/Colophon";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/components/ui/site-data";
import button from "@/components/ui/button.module.css";
import { articleJsonLd, breadcrumbJsonLd, canonicalUrl } from "@/lib/seo/structured-data";
import styles from "./consejo-editorial.module.css";

const PAGE_PATH = "/consejo-editorial";
const PAGE_TITLE = "Consejo editorial y método de verificación";
const PAGE_DESCRIPTION =
  "Cómo verificamos cada dato de Path: los 4 niveles de evidencia, la caducidad de revisión, la separación editorial y cómo unirte como revisor profesional.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: canonicalUrl(PAGE_PATH),
  },
};

type EvidenceTier = {
  level: string;
  title: string;
  sources: string;
  use: string;
  example: string;
};

const EVIDENCE_TIERS: readonly EvidenceTier[] = [
  {
    level: "Nivel 1",
    title: "Fuente oficial primaria",
    sources:
      "Páginas de empleo y notas de prensa de las propias firmas, boletines oficiales y reguladores (BOE, CNMV, colegios profesionales), universidades y bases de convocatorias.",
    use: "Cualquier hecho sobre procesos de selección, requisitos de acceso, fechas publicadas o programas.",
    example:
      "Página oficial de prácticas de una firma en Madrid o el BOE que regula el acceso a la abogacía.",
  },
  {
    level: "Nivel 2",
    title: "Estudios con metodología y estadísticas oficiales",
    sources:
      "Guías salariales publicadas con método declarado (Michael Page, Hays, Robert Walters), estadísticas públicas (INE, SIIU) e informes de asociaciones sectoriales.",
    use: "Rangos salariales por nivel profesional, tamaño de mercado y tendencias, siempre citando año y alcance.",
    example:
      "Informe anual de remuneración por categoría profesional con referencia de página y año de edición.",
  },
  {
    level: "Nivel 3",
    title: "Prensa especializada con fuente nombrada",
    sources:
      "Medios económicos y sectoriales de referencia (como Expansión, Cinco Días o El Confidencial) cuando atribuyen el dato a una fuente identificable.",
    use: "Contexto de sector, fusiones, apertura de oficinas o cambios recientes en planes de contratación.",
    example:
      "Noticia sobre la apertura de una práctica en España atribuida a un comunicado o portavoz oficial.",
  },
  {
    level: "Nivel 4",
    title: "Experiencia contrastada",
    sources:
      "Entrevistas a profesionales en activo, comentarios de revisores y testimonios de estudiantes mayores de 18 años con consentimiento expreso.",
    use: "Cómo se vive el día a día, recomendaciones prácticas y errores habituales. Se etiqueta siempre como «Experiencia» y nunca se presenta como un hecho general.",
    example:
      "Observaciones de un analista de segundo año sobre cómo preparar un caso práctico, claramente atribuidas.",
  },
];

type CadenceRow = {
  scope: string;
  rule: string;
};

const CADENCE_ROWS: readonly CadenceRow[] = [
  {
    scope: "Fechas y convocatorias",
    rule: "Comprobación semanal de ventanas abiertas y enlaces oficiales.",
  },
  {
    scope: "Capítulos de proceso",
    rule: "Revisión cada 6 meses o en cuanto una firma modifica su página oficial de selección.",
  },
  {
    scope: "Capítulos de sueldos",
    rule: "Actualización anual al publicarse una nueva edición del estudio salarial citado.",
  },
  {
    scope: "Resto de capítulos",
    rule: "Revisión completa cada 12 meses, con fecha visible en la cabecera y el pie de la guía.",
  },
  {
    scope: "Errores señalados por lectores",
    rule: "Respuesta en menos de 72 horas y corrección o aclaración documentada en un máximo de 7 días.",
  },
];

export default function ConsejoEditorialPage() {
  const contactEmail = (process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "").trim();
  const mailtoHref = contactEmail
    ? `mailto:${contactEmail}?subject=${encodeURIComponent("Candidatura como revisor en Path")}&body=${encodeURIComponent("Industria:\nPuesto actual y tipo de organización:\nAños de experiencia:\n")}`
    : null;

  const breadcrumbs = breadcrumbJsonLd([
    { name: "Inicio", path: "/" },
    { name: "Consejo editorial", path: PAGE_PATH },
  ]);

  const articleSchema = articleJsonLd({
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    path: PAGE_PATH,
    sectionName: "Transparencia editorial",
  });

  return (
    <Page wide>
      <JsonLd data={breadcrumbs} />
      <JsonLd data={articleSchema} />
      <PageHeader
        aside={<Scene kind="editorial" />}
        eyebrow="Transparencia editorial"
        title={PAGE_TITLE}
        lead="Path no publica rumores ni consejos reciclados. Cada afirmación factual se apoya en una fuente fechada y en un proceso de verificación abierto que cualquier lector puede auditar."
      />

      <div className={styles.content}>
        <section className={styles.section} aria-labelledby="por-que-fuentes">
          <div className={styles.proseBlock}>
            <h2 id="por-que-fuentes" className={styles.sectionTitle}>
              Por qué exigimos fuentes
            </h2>
            <p className={styles.body}>
              Quien empieza una carrera en España suele encontrarse con información opaca,
              contradictoria o copiada de mercados distintos al español. Por eso en Path cada dato
              factual sobre procesos, requisitos, plazos o bandas salariales enlaza a una fuente
              primaria o a un estudio metodológico con fecha de comprobación.
            </p>
            <p className={styles.body}>
              Cuando una firma no publica un dato, como la fecha exacta de apertura de sus prácticas
              o sus bandas salariales internas, Path lo indica de forma explícita en lugar de
              rellenar el hueco con suposiciones. Nunca inferimos fechas ni publicamos salarios
              atribuibles a una empresa concreta si no existen en fuentes públicas contrastables.
            </p>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="niveles-evidencia">
          <div className={styles.sectionHeader}>
            <h2 id="niveles-evidencia" className={styles.sectionTitle}>
              Los 4 niveles de evidencia
            </h2>
            <p className={styles.leadMuted}>
              Clasificamos cada cita según la cercanía y el rigor de la fuente. Los hechos requieren
              nivel 1 o 2; la experiencia personal se separa y se etiqueta de forma visible.
            </p>
          </div>

          <div className={styles.tierGrid}>
            {EVIDENCE_TIERS.map((tier) => (
              <article key={tier.level} className={styles.tierCard}>
                <div className={styles.tierTop}>
                  <span className={styles.tierBadge}>{tier.level}</span>
                  <h3 className={styles.tierTitle}>{tier.title}</h3>
                </div>
                <dl className={styles.tierDetails}>
                  <div className={styles.tierRow}>
                    <dt className={styles.term}>Qué incluye</dt>
                    <dd className={styles.definition}>{tier.sources}</dd>
                  </div>
                  <div className={styles.tierRow}>
                    <dt className={styles.term}>Uso en las guías</dt>
                    <dd className={styles.definition}>{tier.use}</dd>
                  </div>
                  <div className={styles.tierRow}>
                    <dt className={styles.term}>Ejemplo</dt>
                    <dd className={styles.definition}>{tier.example}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>

          <Callout title="Qué nunca aceptamos como fuente" variant="panel">
            Foros anónimos, publicaciones sin atribución verificable, blogs de academias de
            preparación usados como prueba o respuestas generadas por modelos de IA. Si una pista
            aparece en esos canales, solo sirve para ir a buscar el documento oficial original.
          </Callout>
        </section>

        <section className={styles.section} aria-labelledby="caducidad-revision">
          <div className={styles.proseBlock}>
            <h2 id="caducidad-revision" className={styles.sectionTitle}>
              Caducidad visible y revisión profesional
            </h2>
            <p className={styles.body}>
              Cada guía registra dos fechas en sus metadatos editoriales: la fecha de la última
              revisión humana (<code>reviewed_at</code>) y la fecha máxima para la siguiente
              comprobación (<code>next_review</code>). Cuando un capítulo supera esa fecha sin
              renovarse, el sitio muestra automáticamente un aviso de «Pendiente de revisión».
            </p>
            <p className={styles.body}>
              Además, ninguna guía de industria pasa a indexarse en buscadores hasta completar la
              verificación documental y recibir la revisión de profesionales en activo mayores de 18
              años. Para evitar sesgos, ningún revisor valida en solitario afirmaciones sobre su
              propia empresa y sus datos personales de contacto permanecen privados.
            </p>
          </div>

          <div className={styles.seatCard}>
            <p className={styles.seatEyebrow}>Estado actual del consejo (lanzamiento 2027)</p>
            <h3 className={styles.seatTitle}>Plazas de revisión en proceso de incorporación</h3>
            <p className={styles.body}>
              Las plazas del consejo editorial para el lanzamiento de 2027 se encuentran abiertas y
              en fase de incorporación. No publicamos nombres ni citas hasta contar con el visto
              bueno escrito y la revisión completada de cada capítulo. Cuando cada guía quede
              validada, mostrará aquí y en su cabecera el nombre, el puesto, el tipo de organización
              y la fecha de revisión de quien la haya comprobado.
            </p>
          </div>

          <div
            className={styles.cadenceWrap}
            role="group"
            aria-label="Cadencia de actualización editorial"
          >
            {CADENCE_ROWS.map((row) => (
              <div key={row.scope} className={styles.cadenceRow}>
                <span className={styles.cadenceScope}>{row.scope}</span>
                <span className={styles.cadenceRule}>{row.rule}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="separacion-editorial">
          <div className={styles.proseBlock}>
            <h2 id="separacion-editorial" className={styles.sectionTitle}>
              Separación editorial total
            </h2>
            <p className={styles.body}>
              Ninguna empresa, patrocinador o institución puede influir en el contenido editorial,
              comprar menciones ni alterar las descripciones o requisitos publicados en las guías.
              Si existe cualquier acuerdo comercial, aparece separado del texto editorial,
              identificado como patrocinado y seleccionado únicamente por el contexto de la página,
              nunca mediante perfilado de usuarios.
            </p>
            <div>
              <Link href="/legal/patrocinio" className={styles.inlineAction}>
                Leer la política de patrocinio y separación editorial
              </Link>
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="unirse-revisor">
          <div className={styles.ctaPanel}>
            <h2 id="unirse-revisor" className={styles.sectionTitle}>
              ¿Trabajas en alguna de estas industrias?
            </h2>
            <p className={styles.body}>
              Buscamos profesionales mayores de 18 años en España (consultoría, banca de inversión,
              Big Law, data science, inteligencia artificial, private equity o emprendimiento) para
              revisar un capítulo de forma acotada (unos 45 minutos), detectar matices de mercado y
              figurar con crédito público en la guía y en esta página.
            </p>
            <div className={styles.ctaActions}>
              {mailtoHref ? (
                <a href={mailtoHref} className={`${button.button} ${button.primary}`}>
                  Proponerme como revisor
                </a>
              ) : (
                <ButtonLink href={ROUTES.contribute}>Proponerme como revisor</ButtonLink>
              )}
              <ButtonLink href={ROUTES.industries} variant="secondary">
                Ver las guías actuales
              </ButtonLink>
            </div>
          </div>
        </section>

        <Colophon flush>
          <ErrorReportLink pagePath={PAGE_PATH} pageTitle={PAGE_TITLE} />
        </Colophon>
      </div>
    </Page>
  );
}
