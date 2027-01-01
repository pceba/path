import type { Metadata } from "next";
import { Suspense } from "react";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { QuestionBank } from "@/components/question-bank/QuestionBank";
import { QuestionBankClient } from "@/components/question-bank/QuestionBankClient";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";

export const metadata: Metadata = {
  title: "Banco de preguntas",
  description:
    "Las preguntas de la Práctica con IA por industria y por tipo (caso, técnica, comportamiento), con los criterios de una buena respuesta y una vista para imprimir.",
};

/**
 * Filters live in the URL (`?industria=<slug>&tipo=<caso|tecnica|comportamiento>&q=<texto>`) and
 * are read on the client inside `<Suspense>`, while the fallback keeps the full unfiltered bank in
 * the static HTML.
 */
export default function Page() {
  return (
    <>
      <Suspense fallback={<QuestionBank text="" />}>
        <QuestionBankClient />
      </Suspense>
      <NextStepBand actions={[NEXT_STEP_ACTIONS.exercises]} />
    </>
  );
}
