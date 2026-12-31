import type { Metadata } from "next";
import Link from "next/link";
import { INDUSTRIES } from "../../../../content/catalog";
import { Scene } from "@/components/art/Scene";
import { ButtonLink } from "@/components/ui/Button";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/components/ui/site-data";
import { Heading } from "@/components/ui/Typography";
import buttonStyles from "@/components/ui/button.module.css";
import styles from "./para-empresas.module.css";

export const metadata: Metadata = {
  title: "Empresas y organizaciones",
  description:
    "Llega a estudiantes en España que preparan procesos de selección en consultoría, banca de inversión, Big Law, IA y datos. Visibilidad etiquetada, medición sin rastreo y pilotos de primavera.",
};

const VALUE_PILLARS = [
  {
    number: "1",
    title: "Audiencia en contexto",
    body: "Estudiantes leyendo la guía exacta de tu industria y preparando casos, pruebas técnicas o entrevistas. No compras impresiones en tráfico frío: apareces cuando preparan su candidatura.",
  },
  {
    number: "2",
    title: "Medición limpia sin rastreo",
    body: "Medimos visitas agregadas por página de industria y clics a tu web oficial en servidor, sin cookies de terceros ni venta de datos. En la llamada del piloto compartimos las cifras agregadas vigentes.",
  },
  {
    number: "3",
    title: "Independencia que genera confianza",
    body: "Las guías son independientes y citan fuentes verificables; lo patrocinado siempre va separado y etiquetado. Esa credibilidad hace que la atención del candidato valga más.",
  },
] as const;

const COLLABORATION_FORMATS = [
  {
    index: "1",
    tag: "Máximo 3 plazas por industria",
    title: "Programa o evento destacado",
    body: "Presencia etiquetada como «Patrocinado» en la página de tu industria y en el calendario oficial durante la temporada de recruiting. Enlaza directamente a tu convocatoria oficial y se retira de forma automática al expirar.",
    detail: "Pensado para prácticas de verano, programas de graduados, jornadas abiertas y becas.",
  },
  {
    index: "2",
    tag: "1 bloque por envío",
    title: "Espacio en Path Semanal",
    body: "Un único bloque patrocinado y claramente etiquetado por número en la newsletter semanal de procesos y oportunidades, con lectores que se suscriben voluntariamente y declaran las industrias que les interesan.",
    detail:
      "Informamos del número de suscriptores activos en el segmento, sin píxeles de apertura.",
  },
  {
    index: "3",
    tag: "Con asociaciones universitarias",
    title: "Reto Path con asociaciones",
    body: "Competición de casos o taller práctico coorganizado con asociaciones universitarias colaboradoras. Tu firma plantea el caso, participa en el jurado y conoce en directo cómo trabajan los equipos.",
    detail: "Valor formativo real para estudiantes y visibilidad directa en campus.",
  },
  {
    index: "4",
    tag: "5 firmas seleccionadas",
    title: "Piloto de primavera",
    body: "Formato de prueba sin coste esta primavera para cinco organizaciones seleccionadas. Publicamos tu programa o evento etiquetado, medimos el resultado en servidor y cerramos con un informe agregado.",
    detail:
      "Las tarifas públicas de la siguiente temporada se publicarán aquí tras evaluar los pilotos.",
  },
] as const;

const ALLOWED_ITEMS = [
  "Programas de prácticas, graduados, becas y eventos oficiales en su industria correspondiente.",
  "Un único espacio patrocinado y etiquetado por número en Path Semanal.",
  "Retos prácticos y talleres coorganizados con asociaciones universitarias colaboradoras.",
  "Enlace directo a vuestra web oficial de empleo con fechas exactas de inicio y baja automática.",
] as const;

const RED_LINE_ITEMS = [
  "Nunca vendemos CVs, correos ni datos personales de estudiantes.",
  "Nunca alteramos el texto de las guías, las fuentes citadas ni las revisiones profesionales.",
  "Nunca modificamos los resultados de Encaje ni el orden de alertas u ofertas.",
  "Nunca segmentamos contenido patrocinado por curso académico, nota media ni universidad.",
] as const;

const REPORT_DELIVERABLES = [
  {
    index: "1",
    title: "Vistas agregadas de la página de industria",
    body: "Recuento agregado en servidor de las visitas a la página donde ha aparecido tu bloque patrocinado, sin cookies ni seguimiento individual.",
  },
  {
    index: "2",
    title: "Clics al enlace oficial medidos en servidor",
    body: "Número total de clics hacia vuestra página oficial de convocatoria o evento, medidos de forma transparente en el salto saliente.",
  },
  {
    index: "3",
    title: "Suscriptores activos en el segmento",
    body: "Cifra agregada de estudiantes que han declarado interés voluntario por tu industria en Path Semanal y alertas.",
  },
  {
    index: "4",
    title: "Calendario con baja automática al expirar",
    body: "Fechas exactas de publicación y retirada automática del espacio patrocinado al vencer el plazo para que nunca quede una convocatoria caducada.",
  },
] as const;

export default function ParaEmpresasPage() {
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "";
  const pilotSubject = encodeURIComponent("Piloto empresas en Path");
  const mailtoHref = contactEmail ? `mailto:${contactEmail}?subject=${pilotSubject}` : "";
  const buttonClass = `${buttonStyles.button} ${buttonStyles.primary}`;

  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="companies" />}
        eyebrow="Para empresas y organizaciones"
        title="Llega a estudiantes que preparan vuestros procesos en España"
        lead="Path es una guía gratuita y con fuentes para empezar una carrera. Los estudiantes leen y practican siempre gratis; las empresas y organizaciones financian el proyecto con visibilidad contextual, etiquetada y separada del contenido editorial, sin cookies ni rastreo."
        actions={
          <>
            {mailtoHref ? (
              <a href={mailtoHref} className={buttonClass}>
                Solicitar piloto de primavera
                <span className={buttonStyles.arrow} aria-hidden="true">
                  →
                </span>
              </a>
            ) : (
              <ButtonLink href="#piloto" variant="primary" arrow>
                Solicitar piloto de primavera
              </ButtonLink>
            )}
            <ButtonLink href="#formatos" variant="secondary">
              Ver formatos de colaboración
            </ButtonLink>
          </>
        }
      />

      <div className={styles.page}>
        <section aria-label="Propuesta de valor para equipos de talento" className={styles.section}>
          <ol className={styles.pillars}>
            {VALUE_PILLARS.map((pillar) => (
              <li key={pillar.number} className={styles.pillar}>
                <span className={styles.pillarNumber} aria-hidden="true">
                  {pillar.number}
                </span>
                <h2 className={styles.pillarTitle}>{pillar.title}</h2>
                <p className={styles.pillarBody}>{pillar.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="industrias-cubiertas" className={styles.industriesBand}>
          <div className={styles.industriesIntro}>
            <h2 id="industrias-cubiertas" className={styles.industriesTitle}>
              Siete industrias en España, con datos reales compartidos en la llamada
            </h2>
            <p className={styles.industriesNote}>
              No publicamos estimaciones ni cifras infladas. Durante la llamada del piloto
              compartimos contigo los contadores agregados en servidor de cada industria y el
              volumen de suscriptores que han declarado interés en tu sector, sin perfilado ni venta
              de datos.
            </p>
          </div>
          <ul className={styles.industryList}>
            {INDUSTRIES.map((industry) => (
              <li key={industry.slug}>
                <Link href={`/industrias/${industry.slug}`} className={styles.industryLink}>
                  {industry.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section id="formatos" aria-labelledby="formatos-titulo" className={styles.section}>
          <div className={styles.sectionHeader}>
            <Heading level="h2" as="h2" id="formatos-titulo">
              Cuatro formas claras de participar
            </Heading>
            <p className={styles.sectionLead}>
              Esta primavera arrancamos con pilotos gratuitos para cinco firmas y compartimos
              resultados reales al cierre. Las tarifas públicas y sin descuentos ocultos se
              publicarán en esta página a partir de la siguiente temporada.
            </p>
          </div>

          <ol className={styles.formatsGrid}>
            {COLLABORATION_FORMATS.map((format) => (
              <li key={format.index} className={styles.formatCard}>
                <div className={styles.formatTop}>
                  <span className={styles.formatIndex} aria-hidden="true">
                    {format.index}
                  </span>
                  <span className={styles.formatTag}>{format.tag}</span>
                </div>
                <h3 className={styles.formatTitle}>{format.title}</h3>
                <p className={styles.formatBody}>{format.body}</p>
                <p className={styles.formatDetail}>{format.detail}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="cortafuegos-titulo" className={styles.section}>
          <div className={styles.sectionHeader}>
            <Heading level="h2" as="h2" id="cortafuegos-titulo">
              Qué puedes patrocinar y qué nunca hacemos
            </Heading>
            <p className={styles.sectionLead}>
              Los estudiantes confían en Path porque las guías no se compran. Mantener esa
              separación intacta es la mejor garantía para quienes leen y para quienes patrocinan.
            </p>
          </div>

          <div className={styles.firewallGrid}>
            <div className={`${styles.firewallPanel} ${styles.firewallAllowed}`}>
              <div className={styles.firewallHeading}>
                <h3 className={styles.firewallTitle}>Qué puedes patrocinar</h3>
                <span className={styles.firewallBadgeAllowed}>Etiquetado siempre</span>
              </div>
              <ul className={styles.firewallList}>
                {ALLOWED_ITEMS.map((item) => (
                  <li key={item} className={styles.firewallItem}>
                    <span className={styles.markerAllowed} aria-hidden="true">
                      +
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className={`${styles.firewallPanel} ${styles.firewallForbidden}`}>
              <div className={styles.firewallHeading}>
                <h3 className={styles.firewallTitle}>Líneas rojas que nunca vendemos</h3>
                <span className={styles.firewallBadgeForbidden}>Sin excepciones</span>
              </div>
              <ul className={styles.firewallList}>
                {RED_LINE_ITEMS.map((item) => (
                  <li key={item} className={styles.firewallItem}>
                    <span className={styles.markerForbidden} aria-hidden="true">
                      x
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className={styles.firewallFoot}>
            <p className={styles.firewallFootText}>
              Todas las reglas de etiquetado, caducidad e independencia editorial están publicadas
              de forma abierta.
            </p>
            <Link href="/legal/patrocinio" className={styles.policyLink}>
              <span>Leer la política de patrocinio</span>
              <span aria-hidden="true">&rarr;</span>
            </Link>
          </div>
        </section>

        <section aria-labelledby="informe-titulo" className={styles.section}>
          <div className={styles.reportLayout}>
            <div className={styles.reportIntro}>
              <Heading level="h2" as="h2" id="informe-titulo">
                Qué incluye el informe de resultados
              </Heading>
              <p className={styles.sectionLead}>
                Cada colaboración y cada piloto cierran con un resumen de una página con métricas
                agregadas medidas en servidor, sin rastreo a personas.
              </p>
              <p className={styles.reportNote}>
                Así tu equipo de talento puede valorar el retorno con datos limpios y comparables
                antes de comprometer presupuesto de campaña.
              </p>
            </div>

            <ol className={styles.reportList}>
              {REPORT_DELIVERABLES.map((item) => (
                <li key={item.index} className={styles.reportItem}>
                  <span className={styles.reportIndex} aria-hidden="true">
                    {item.index}
                  </span>
                  <div className={styles.reportContent}>
                    <h3 className={styles.reportTitle}>{item.title}</h3>
                    <p className={styles.reportBody}>{item.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="piloto"
          aria-labelledby="piloto-titulo"
          className={`inverse ${styles.ctaBand}`}
        >
          <div className={styles.ctaRoute} aria-hidden="true" />
          <div className={styles.ctaInner}>
            <div className={styles.ctaCopy}>
              <h2 id="piloto-titulo" className={styles.ctaTitle}>
                Hablamos 15 minutos sobre vuestra próxima convocatoria
              </h2>
              <p className={styles.ctaLead}>
                Revisamos contigo las cifras agregadas vigentes de tu industria, valoramos si encaja
                un piloto gratuito esta primavera y respondemos cualquier duda sobre cómo medimos
                sin rastreo.
              </p>
            </div>

            <div className={styles.ctaActions}>
              <div className={styles.ctaButtons}>
                {mailtoHref ? (
                  <a href={mailtoHref} className={buttonClass}>
                    Solicitar llamada de 15 minutos
                    <span className={buttonStyles.arrow} aria-hidden="true">
                      →
                    </span>
                  </a>
                ) : (
                  <ButtonLink href={ROUTES.contribute} variant="primary" arrow>
                    Contactar con Path
                  </ButtonLink>
                )}
                <Link href="/legal/patrocinio" className={styles.inverseLink}>
                  Política de patrocinio
                </Link>
              </div>

              <p className={styles.ctaMeta}>
                {contactEmail ? (
                  <>
                    También puedes escribirnos directamente a{" "}
                    <a href={mailtoHref} className={styles.ctaEmailLink}>
                      {contactEmail}
                    </a>{" "}
                    indicando tu industria y fechas previstas.
                  </>
                ) : (
                  "Mientras habilitamos el buzón dedicado para empresas, te atendemos desde nuestra página de colaboración."
                )}
              </p>
            </div>
          </div>
        </section>
      </div>
    </Page>
  );
}
