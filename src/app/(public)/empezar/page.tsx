import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import { SceneCards, type SceneCard } from "@/components/art/SceneCards";
import { ResumeStudyBanner } from "@/components/study/ResumeStudyBanner";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/components/ui/site-data";
import { Heading } from "@/components/ui/Typography";
import styles from "./empezar.module.css";

export const metadata: Metadata = {
  title: "¿En qué punto estás?",
  description:
    "Cuéntanos en qué punto estás y te llevamos a la página que te sirve: diagnóstico, encaje con tu CV, preparación o comunidad. Sin cuenta y sin guardar nada.",
};

/**
 * The triage (docs/design/product-map-neon.md §2 and §5). Five exits, each a plain link: the
 * answer is the destination, so nothing is stored, no JavaScript is needed, and a keyboard or
 * screen reader gets a list of five links. Order follows how far along someone is.
 */
const EXITS: readonly SceneCard[] = [
  {
    title: "No sé qué industria encaja conmigo",
    eyebrow: "Diagnóstico",
    text: "Ocho preguntas para ordenar las industrias según tú. No guardamos tus respuestas.",
    href: ROUTES.diagnostic,
    scene: "diagnostic",
  },
  {
    title: "Ya tengo CV y busco ofertas",
    eyebrow: "Encaje",
    text: "Tu CV frente a industrias y ofertas. Se procesa en tu navegador y no sale de él.",
    href: ROUTES.fit,
    scene: "fit",
  },
  {
    title: "Quiero repasar pruebas y ejercicios",
    eyebrow: "Preparación",
    text: "Guías de las seis pruebas, ejercicios sin IA y práctica para preparar cada fase.",
    href: ROUTES.prep,
    scene: "prep",
  },
  {
    title: "Quiero conocer gente o clubes",
    eyebrow: "Comunidad",
    text: "Preguntas de otros estudiantes, práctica en pareja (18+) y asociaciones.",
    href: ROUTES.community,
    scene: "community",
  },
  {
    title: "Quiero un plan de estudio por fechas",
    eyebrow: "Mi estudio",
    text: "Elige tu industria, fija la fecha objetivo y guarda tu avance en este navegador.",
    href: ROUTES.study,
    scene: "study",
  },
];

export default function EmpezarPage() {
  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="start" />}
        eyebrow="Tu punto de partida"
        title="¿En qué punto estás?"
        lead="Elige lo que más se parece a tu situación hoy y te llevamos a la página que te sirve. No hace falta cuenta y no guardamos tu respuesta."
      />
      <ResumeStudyBanner />
      <section className={styles.wrap} aria-labelledby="empezar-question">
        <Heading level="h2" id="empezar-question">
          Hoy me pasa esto
        </Heading>
        <SceneCards items={EXITS} />
      </section>
    </Page>
  );
}
