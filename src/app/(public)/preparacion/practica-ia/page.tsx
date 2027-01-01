import type { Metadata } from "next";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { PracticeApp } from "@/components/practice/PracticeApp";
import { Page } from "@/components/ui/Page";
import { PageActionSlot } from "@/components/ui/PageAction";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/components/ui/site-data";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import styles from "./practica.module.css";

export const metadata: Metadata = {
  title: "Práctica de entrevistas con IA",
  description:
    "Practica casos de consultoría, M&A, legal y startup, preguntas técnicas de finanzas o IA y datos, o comportamiento con tu propia clave de IA. La clave no sale de tu navegador.",
};

export default function PracticePage() {
  return (
    <>
      <Page wide>
        <PageHeader
          trail={[{ href: ROUTES.prep, label: "Preparación" }]}
          title="Práctica de entrevistas con IA"
          lead="Practica la entrevista antes de la entrevista. Un entrevistador de IA te lleva un caso, te hace preguntas técnicas o de comportamiento y al final te da una valoración con una rúbrica. Con cronómetro y, si tu navegador lo permite, también por voz."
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
        <PracticeApp syncFromUrl />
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
      <NextStepBand actions={[NEXT_STEP_ACTIONS.questionBank, NEXT_STEP_ACTIONS.offers]} />
    </>
  );
}
