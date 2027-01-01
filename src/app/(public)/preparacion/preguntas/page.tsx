import type { Metadata } from "next";
import { Suspense } from "react";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { QuestionBank } from "@/components/question-bank/QuestionBank";
import { QuestionBankClient } from "@/components/question-bank/QuestionBankClient";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import type { Criterion, ModeId } from "@/lib/practice/mode-meta";
import { QUESTIONS, rubricOf, type ClientBankQuestion } from "@/lib/question-bank/questions";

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
  const questions: ClientBankQuestion[] = QUESTIONS.map(
    ({ id, type, mode, topic, text, industries, fictional }) => ({
      id,
      type,
      mode,
      topic,
      text,
      industries,
      fictional,
    }),
  );
  const rubricsByMode = Object.fromEntries(QUESTIONS.map((q) => [q.mode, rubricOf(q)])) as Record<
    ModeId,
    readonly Criterion[]
  >;

  return (
    <>
      <Suspense
        fallback={<QuestionBank text="" questions={questions} rubricsByMode={rubricsByMode} />}
      >
        <QuestionBankClient questions={questions} rubricsByMode={rubricsByMode} />
      </Suspense>
      <NextStepBand actions={[NEXT_STEP_ACTIONS.exercises]} />
    </>
  );
}
