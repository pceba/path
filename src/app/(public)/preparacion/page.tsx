import type { Metadata } from "next";
import Link from "next/link";
import { Scene, type SceneKind } from "@/components/art/Scene";
import { PREP_PHOTOS } from "@/components/guide/prep-photos";
import { PrepLibrary, type PrepCard } from "@/components/library/PrepLibrary";
import { ResumeStudyBanner } from "@/components/study/ResumeStudyBanner";
import { Page, PageHeader, ROUTES } from "@/components/ui";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import styles from "./preparacion.module.css";
import { getIndustry, INDUSTRIES, PREP_GUIDES, prepHref } from "../../../../content/catalog";

export const metadata: Metadata = {
  title: "Preparación de procesos",
  description:
    "CV y carta, guías de selección, ejercicios sin IA, banco de preguntas, práctica con IA y recursos para preparar un proceso de selección.",
};

/** Everything inside Preparación but the guides, which have their own section below. */
const AREAS: readonly { href: string; title: string; text: string; scene: SceneKind }[] = [
  {
    href: ROUTES.study,
    scene: "study",
    title: "Mi estudio y plan",
    text: "Plan para tu entrevista, progreso por sector, apuntes y cola de repaso.",
  },
  {
    href: ROUTES.cvBlock,
    scene: "cv",
    title: "CV y carta",
    text: "Guía, reglas por sector y plantillas, con la revisión del CV con IA.",
  },
  {
    href: ROUTES.exercises,
    scene: "exercises",
    title: "Ejercicios sin IA",
    text: "Gimnasio de cálculo mental, lectura de gráficos (Exhibit Drill) y un ejercicio guiado por industria.",
  },
  {
    href: ROUTES.questionBank,
    scene: "questions",
    title: "Banco de preguntas",
    text: "Preguntas tipo y una rúbrica que puedes imprimir.",
  },
  {
    href: ROUTES.practiceAi,
    scene: "practice",
    title: "Práctica con IA",
    text: "Entrevistas simuladas con tu propia clave, que no sale de tu navegador.",
  },
  {
    href: ROUTES.resources,
    scene: "resources",
    title: "Recursos",
    text: "Biblioteca de material externo revisado, con la fecha de revisión.",
  },
];

export default function PreparationIndex() {
  // The CV guide is the CV block (listed above), not a card here.
  const cards: PrepCard[] = PREP_GUIDES.filter((g) => g.slug !== "cv-y-carta").map((g) => ({
    slug: g.slug,
    href: prepHref(g.slug),
    title: g.title,
    summary: g.summary,
    industries: g.industries,
    where:
      g.industries.length === INDUSTRIES.length
        ? "Todas las industrias"
        : g.industries.map((s) => getIndustry(s)?.title ?? s).join(", "),
    ready: g.hasContent,
    photo: PREP_PHOTOS[g.slug],
  }));
  const industries = INDUSTRIES.map((i) => ({ slug: i.slug, title: i.title }));
  return (
    <Page wide>
      <Breadcrumbs
        items={[
          { href: ROUTES.home, label: "Inicio" },
          { href: ROUTES.prep, label: "Preparación" },
        ]}
      />
      <PageHeader
        aside={<Scene kind="prep" />}
        size="tool"
        title="Preparación de procesos"
        eyebrow="Preparación"
        lead="Prepara tu CV, las pruebas y las entrevistas paso a paso, con guías, ejercicios sin IA y práctica con tu propia clave."
      />

      <ResumeStudyBanner />

      <section aria-labelledby="areas" className={styles.areas}>
        <h2 id="areas" className={styles.areasTitle}>
          Qué hay en Preparación
        </h2>
        <ul className={styles.areaList}>
          {AREAS.map((a) => (
            <li key={a.title}>
              <Link href={a.href} className={styles.areaLink}>
                <Scene kind={a.scene} className={styles.areaScene} />
                <span className={styles.areaBody}>
                  <span className={styles.areaName}>{a.title}</span>
                  <span className={styles.areaText}>{a.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="guias-titulo" id="guias" className={styles.areas}>
        <h2 id="guias-titulo" className={styles.areasTitle}>
          Guías de selección
        </h2>
        <p className={styles.areaLead}>
          Lo que se prepara una vez y sirve en varias industrias. Cada guía dice dónde se usa.
        </p>
        <PrepLibrary cards={cards} industries={industries} />
      </section>
    </Page>
  );
}
