import type { Metadata } from "next";
import { PracticeApp } from "@/components/practice/PracticeApp";
import { MODES, type ModeId } from "@/lib/practice/modes";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import { Page, PageActionSlot, PageHeader, ROUTES } from "@/components/ui";
import styles from "./practica.module.css";

export const metadata: Metadata = {
  title: "Práctica de entrevistas con IA",
  description:
    "Practica un caso de consultoría (estimación de mercado, rentabilidad o compra de una empresa), preguntas técnicas de finanzas o una entrevista de comportamiento con tu propia clave de IA. La clave no sale de tu navegador.",
};

type Search = Promise<{ modo?: string | string[] }>;

/** `?modo=<ModeId>` picks the starting mode; unknown values fall back to the default. */
function modeFrom(value: string | string[] | undefined): ModeId | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return MODES.find((m) => m.id === v)?.id;
}

export default async function PracticePage({ searchParams }: { searchParams: Search }) {
  const { modo } = await searchParams;
  return (
    <>
      <Page wide>
        <Breadcrumbs
          items={[
            { href: ROUTES.home, label: "Inicio" },
            { href: ROUTES.prep, label: "Preparación" },
            { href: ROUTES.practiceAi, label: "Práctica con IA" },
          ]}
        />
        <PageHeader
          size="tool"
          eyebrow="Preparación"
          title="Práctica de entrevistas con IA"
          lead="Practica la entrevista antes de la entrevista. Un entrevistador de IA te lleva un caso, te hace preguntas técnicas o de comportamiento y al final te da feedback con una rúbrica. Con cronómetro y, si tu navegador lo permite, también por voz. Usas tu propia clave de API: nosotros no la vemos."
        >
          <ul className={styles.points}>
            <li>
              <strong>Tu clave no sale de tu navegador.</strong> Las llamadas van directas de tu
              pestaña al proveedor, sin pasar por Path.
            </li>
            <li>
              <strong>La conversación no se guarda.</strong> Vive en la página y puedes descargarla.
              Solo se quedan tus puntuaciones, en este navegador, para ver tu progreso.
            </li>
            <li>
              <strong>Paga tu proveedor, no nosotros.</strong> Gemini tiene nivel gratuito; con
              Anthropic u OpenAI pagas por uso.
            </li>
          </ul>
        </PageHeader>
        <PracticeApp initialMode={modeFrom(modo)} />
        <section className={styles.fine} aria-label="Límites">
          <p>
            El entrevistador es una IA: puede equivocarse y no conoce los procesos reales de ninguna
            firma. Los casos y las cifras son inventados. Úsalo para ganar soltura, no como fuente
            de datos del sector.
          </p>
        </section>
      </Page>
      {/* Phones: Enviar / Detener stick above the bottom bar while a session is running. */}
      <PageActionSlot name="primary" label="Práctica" />
    </>
  );
}
