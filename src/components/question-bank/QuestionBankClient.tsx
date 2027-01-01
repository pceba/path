"use client";

import { useState } from "react";
import { useFilterParams } from "@/components/ui/useFilterParams";
import type { Criterion, ModeId } from "@/lib/practice/mode-meta";
import { parseType, type ClientBankQuestion, type QuestionType } from "@/lib/question-bank/helpers";
import { getIndustryMeta } from "../../../content/catalog-meta";
import { QuestionBank } from "./QuestionBank";

/** Trims and caps a query param to 80 chars (public page: never trust URL input length). */
function capParam(value: string | null): string | undefined {
  return value?.trim().slice(0, 80) || undefined;
}

type State = {
  industria: string | undefined;
  tipo: QuestionType | undefined;
  q: string;
};

/**
 * Reads `?industria=`, `?tipo=`, and `?q=` on the client via `useFilterParams()` inside a
 * `<Suspense>` boundary so `/preparacion/preguntas` stays statically prerendered.
 */
export function QuestionBankClient({
  questions,
  rubricsByMode,
}: {
  questions: readonly ClientBankQuestion[];
  rubricsByMode: Record<ModeId, readonly Criterion[]>;
}) {
  const { get, set } = useFilterParams();
  const [state, setState] = useState<State>(() => {
    const rawIndustria = capParam(get("industria"));
    const industria = rawIndustria ? getIndustryMeta(rawIndustria)?.slug : undefined;
    const tipo = parseType(capParam(get("tipo")));
    const q = capParam(get("q")) ?? "";
    return { industria, tipo, q };
  });

  const update = (next: State) => {
    setState(next);
    set({
      industria: next.industria ?? null,
      tipo: next.tipo ?? null,
      q: next.q || null,
    });
  };

  return (
    <QuestionBank
      industry={state.industria ? getIndustryMeta(state.industria) : undefined}
      type={state.tipo}
      text={state.q}
      questions={questions}
      rubricsByMode={rubricsByMode}
      onSelectIndustry={(industria) => update({ ...state, industria })}
      onSelectType={(tipo) => update({ ...state, tipo })}
      onSearchSubmit={(q) => update({ ...state, q })}
      onClearAll={() => update({ industria: undefined, tipo: undefined, q: "" })}
    />
  );
}
