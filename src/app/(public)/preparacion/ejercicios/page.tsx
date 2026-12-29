import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { INDUSTRIES, pageHref } from "../../../../../content/catalog";
import { Scene } from "@/components/art/Scene";
import { SceneCards, type SceneCard } from "@/components/art/SceneCards";
import { LazyExhibitDrill } from "@/components/exercises/LazyExhibitDrill";
import { LazyFlashcardDrill } from "@/components/exercises/LazyFlashcardDrill";
import { MathDrill } from "@/components/exercises/MathDrill";
import { INDUSTRY_NOTES } from "@/components/home/industries/notes";
import { HubExerciseStatus } from "@/components/study/HubExerciseStatus";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import { Page, PageHeader, ROUTES, Tag } from "@/components/ui";
import styles from "./ejercicios.module.css";

export const metadata: Metadata = {
  title: "Ejercicios sin IA",
  description:
    "Gimnasio interactivo de cálculo mental para casos y finanzas, y los ejercicios guiados de cada industria. Sin cuenta y sin clave.",
};

const CRUMBS = [
  { href: ROUTES.home, label: "Inicio" },
  { href: ROUTES.prep, label: "Preparación" },
  { href: ROUTES.exercises, label: "Ejercicios" },
];

const CROSS_LINKS: readonly SceneCard[] = [
  {
    href: ROUTES.questionBank,
    scene: "questions",
    title: "Banco de preguntas",
    text: "Preguntas de caso, técnicas y de comportamiento con rúbrica imprimible.",
  },
  {
    href: ROUTES.practiceAi,
    scene: "practice",
    title: "Práctica con IA",
    text: "Simula una entrevista completa por escrito usando tu propia clave de IA.",
  },
];

const ORDERED_INDUSTRIES = [...INDUSTRIES].sort((a, b) =>
  a.slug === "consultoria" ? -1 : b.slug === "consultoria" ? 1 : 0,
);

export default function PageExercises() {
  return (
    <Page wide>
      <Breadcrumbs items={CRUMBS} />
      <PageHeader
        aside={<Scene kind="exercises" />}
        size="tool"
        eyebrow="Preparación"
        title="Ejercicios prácticos sin IA"
        lead="Practica cálculo mental de entrevistas al instante y accede al ejercicio de cada industria. Todo corre en tu navegador: sin cuenta, sin clave de IA y con corrección inmediata."
      />

      <div className={styles.stack}>
        <section aria-labelledby="gimnasio-h" className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 id="gimnasio-h" className={styles.sectionTitle}>
              Gimnasio de cálculo mental
            </h2>
            <p className={styles.sectionLead}>
              Entrena márgenes, crecimiento compuesto, punto de equilibrio y estimación de mercado
              con trucos paso a paso. Empieza sin reloj o activa el sprint de 60 segundos.
            </p>
          </div>
          <MathDrill />
        </section>

        <section aria-labelledby="exhibit-drill-h" className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 id="exhibit-drill-h" className={styles.sectionTitle}>
              Lectura rápida de gráficos y tablas (Exhibit Drill)
            </h2>
            <p className={styles.sectionLead}>
              Interpreta tablas financieras y gráficos de negocio como en una entrevista de caso o
              finanzas. Activa el sprint de 90 segundos por gráfico y guarda tu progreso en este
              navegador sin crear cuenta.
            </p>
          </div>
          <LazyExhibitDrill />
        </section>

        <section aria-labelledby="flashcards-h" className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 id="flashcards-h" className={styles.sectionTitle}>
              Flashcards de repaso activo (42 conceptos)
            </h2>
            <p className={styles.sectionLead}>
              Repasa conceptos clave de las siete industrias con repetición espaciada en tu propio
              navegador. Gira cada tarjeta, lee el consejo de respuesta y marca cuánto la dominas.
            </p>
          </div>
          <LazyFlashcardDrill />
        </section>

        <section aria-labelledby="industrias-ejercicios-h" className={styles.section}>
          <div className={styles.sectionHead}>
            <h2 id="industrias-ejercicios-h" className={styles.sectionTitle}>
              Casos y ejercicios por industria
            </h2>
            <p className={styles.sectionLead}>
              Las siete industrias cuentan con su propio simulador interactivo paso a paso dentro de
              la guía, con visualización en directo, corrección inmediata y guardado local en este
              navegador.
            </p>
          </div>

          <ul className={styles.industryGrid}>
            {ORDERED_INDUSTRIES.map((industry) => {
              const isFeatured = industry.slug === "consultoria";
              const exerciseChapter = industry.sections.find((s) => s.slug === "ejercicio");
              const summary = exerciseChapter?.summary ?? industry.line;
              const { photo } = INDUSTRY_NOTES[industry.slug];

              return (
                <li
                  key={industry.slug}
                  className={styles.industryItem}
                  data-featured={isFeatured ? "true" : undefined}
                >
                  <Link
                    href={pageHref(industry.slug, "ejercicio")}
                    className={styles.industryCard}
                    data-featured={isFeatured ? "true" : undefined}
                  >
                    {photo ? (
                      <Image
                        src={photo.src}
                        alt=""
                        sizes={
                          isFeatured
                            ? "(min-width: 44rem) 32rem, 100vw"
                            : "(min-width: 64rem) 25rem, (min-width: 44rem) 50vw, 100vw"
                        }
                        className={styles.cardPhoto}
                      />
                    ) : null}
                    <div className={styles.cardHead}>
                      <h3 className={styles.cardTitle}>{industry.title}</h3>
                      <div className={styles.cardTags}>
                        <Tag tone="accent" variant="solid">
                          Interactivo
                        </Tag>
                        <HubExerciseStatus slug={industry.slug} compact />
                      </div>
                    </div>
                    <p className={styles.cardSummary}>{summary}</p>
                    <span className={styles.cardAction}>
                      {isFeatured ? "Abrir caso interactivo" : "Abrir simulador interactivo"}
                      <span aria-hidden="true">→</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="otras-practicas-h" className={styles.crossSection}>
          <h2 id="otras-practicas-h" className={styles.sectionTitle}>
            Otras formas de practicar
          </h2>
          <SceneCards items={CROSS_LINKS} />
        </section>
      </div>
    </Page>
  );
}
