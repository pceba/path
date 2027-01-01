import type { Metadata } from "next";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/components/ui/site-data";
import { Quiz } from "@/components/quiz/Quiz";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";

export const metadata: Metadata = {
  title: "¿Qué industria encaja contigo?",
  description:
    "Ocho preguntas para orientarte entre consultoría, banca de inversión, Big Law, private equity, data science e inteligencia artificial. Sin cuenta y sin guardar nada.",
};

export default function DiagnosticoPage() {
  return (
    <>
      <Page wide>
        <PageHeader
          trail={[{ href: ROUTES.industries, label: "Industrias" }]}
          title="¿Qué industria encaja contigo?"
          lead="Ocho preguntas, un minuto. No guardamos tus respuestas: todo ocurre en tu navegador y no se envía nada."
        />
        <Quiz />
      </Page>
      <NextStepBand actions={[NEXT_STEP_ACTIONS.industriesMap, NEXT_STEP_ACTIONS.fit]} />
    </>
  );
}
