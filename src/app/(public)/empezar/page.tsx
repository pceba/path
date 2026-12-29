import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import { ResumeStudyBanner } from "@/components/study/ResumeStudyBanner";
import { Card, Heading, Page, PageHeader, ROUTES } from "@/components/ui";
import styles from "./empezar.module.css";

export const metadata: Metadata = {
  title: "¿En qué punto estás?",
  description:
    "Cuéntanos en qué punto estás y te llevamos a la página que te sirve: diagnóstico, encaje con tu CV, preparación o comunidad. Sin cuenta y sin guardar nada.",
};

/**
 * The triage (docs/design/product-map-neon.md §2 and §5). Four exits, each a plain link: the
 * answer is the destination, so nothing is stored, no JavaScript is needed, and a keyboard or
 * screen reader gets a list of four links. Order follows how far along someone is.
 */
const EXITS = [
  {
    answer: "No sé qué industria encaja conmigo",
    name: "Diagnóstico",
    text: "Ocho preguntas para ordenar las industrias según tú. No guardamos tus respuestas.",
    href: ROUTES.diagnostic,
  },
  {
    answer: "Ya tengo CV y busco ofertas",
    name: "Encaje",
    text: "Tu CV frente a industrias y ofertas. Se procesa en tu navegador y no sale de él.",
    href: ROUTES.fit,
  },
  {
    answer: "Tengo una entrevista pronto",
    name: "Preparación",
    text: "Guías, ejercicios y práctica para llegar con el proceso claro.",
    href: ROUTES.prep,
  },
  {
    answer: "Quiero conocer gente o clubes",
    name: "Comunidad",
    text: "Preguntas de otros estudiantes, práctica en pareja (18+) y asociaciones.",
    href: ROUTES.community,
  },
  {
    answer: "Ya sé mi industria y tengo entrevista pronto",
    name: "Mi estudio",
    text: "Crea un plan por fechas, sigue tu avance y guarda apuntes en este navegador.",
    href: ROUTES.study,
  },
] as const;

export default function EmpezarPage() {
  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="start" />}
        size="tool"
        eyebrow="Empezar"
        title="¿En qué punto estás?"
        lead="Elige lo que más se parece a tu situación hoy y te llevamos a la página que te sirve. No hace falta cuenta y no guardamos tu respuesta."
      />
      <ResumeStudyBanner />
      <section className={styles.wrap} aria-labelledby="empezar-question">
        <Heading level="h2" id="empezar-question">
          Hoy me pasa esto
        </Heading>
        <ul className={styles.list}>
          {EXITS.map((e) => (
            <li key={e.href}>
              <Card variant="link" eyebrow={e.name} title={e.answer} href={e.href}>
                {e.text}
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}
