import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import { PracticeApp, type SelectedQuestion } from "@/components/practice/PracticeApp";
import { MODE_META, type ModeId } from "@/lib/practice/mode-meta";
import { findQuestion } from "@/lib/question-bank/questions";
import { Page } from "@/components/ui/Page";
import { PageActionSlot } from "@/components/ui/PageAction";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/components/ui/site-data";
import styles from "./practica.module.css";

export const metadata: Metadata = {
  title: "Práctica de entrevistas con IA",
  description:
    "Practica casos de consultoría, M&A, legal y startup, preguntas técnicas de finanzas o IA y datos, o comportamiento con tu propia clave de IA. La clave no sale de tu navegador.",
};

type Search = Promise<{
  modo?: string | string[];
  industria?: string | string[];
  pregunta?: string | string[];
}>;

const INDUSTRY_MODE: Record<string, ModeId> = {
  consultoria: "consultoria",
  "banca-de-inversion": "tecnicas",
  "private-equity": "fusiones",
  "big-law": "legal",
  "inteligencia-artificial": "iadatos",
  "data-science": "iadatos",
  emprendimiento: "startup",
};

/**
 * `?modo=<ModeId>` picks the starting mode; when omitted, `?industria=<slug>` maps to the closest
 * practice mode. Unknown values fall back to the default.
 */
function modeFrom(
  modo: string | string[] | undefined,
  industria: string | string[] | undefined,
): ModeId | undefined {
  const modeValue = Array.isArray(modo) ? modo[0] : modo;
  const direct = MODE_META.find((m) => m.id === modeValue)?.id;
  if (direct) return direct;
  const industryValue = Array.isArray(industria) ? industria[0] : industria;
  if (!industryValue) return undefined;
  const mapped = INDUSTRY_MODE[industryValue];
  return mapped ? MODE_META.find((m) => m.id === mapped)?.id : undefined;
}

export default async function PracticePage({ searchParams }: { searchParams: Search }) {
  const { modo, industria, pregunta } = await searchParams;
  const questionId = Array.isArray(pregunta) ? pregunta[0] : pregunta;
  const resolved = findQuestion(questionId);
  const initialQuestion: SelectedQuestion | undefined = resolved
    ? {
        id: resolved.id,
        topic: resolved.topic,
        text: resolved.text,
        mode: resolved.mode,
      }
    : undefined;
  const initialMode = initialQuestion ? initialQuestion.mode : modeFrom(modo, industria);
  return (
    <>
      <Page wide>
        <PageHeader
          aside={<Scene kind="practice" />}
          trail={[{ href: ROUTES.prep, label: "Preparación" }]}
          title="Práctica de entrevistas con IA"
          lead="Practica la entrevista antes de la entrevista. Un entrevistador de IA te lleva un caso, te hace preguntas técnicas o de comportamiento y al final te da una valoración con una rúbrica. Con cronómetro y, si tu navegador lo permite, también por voz. Usas tu propia clave de API: nosotros no la vemos."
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
              <strong>Pagas a tu proveedor, no a nosotros.</strong> En el EEE recomendamos usar una
              clave de pago de Gemini (por privacidad y términos de datos); con Anthropic u OpenAI
              también pagas por uso.
            </li>
          </ul>
        </PageHeader>
        <PracticeApp initialMode={initialMode} initialQuestion={initialQuestion} />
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
