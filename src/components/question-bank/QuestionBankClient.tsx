"use client";

import { useState } from "react";
import { useFilterParams } from "@/components/ui/useFilterParams";
import { parseType, type QuestionType } from "@/lib/question-bank/questions";
import { getIndustry } from "../../../content/catalog";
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
export function QuestionBankClient() {
  const { get, set } = useFilterParams();
  const [state, setState] = useState<State>(() => {
    const rawIndustria = capParam(get("industria"));
    const industria = rawIndustria ? getIndustry(rawIndustria)?.slug : undefined;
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
      industry={state.industria ? getIndustry(state.industria) : undefined}
      type={state.tipo}
      text={state.q}
      onSelectIndustry={(industria) => update({ ...state, industria })}
      onSelectType={(tipo) => update({ ...state, tipo })}
      onSearchSubmit={(q) => update({ ...state, q })}
      onClearAll={() => update({ industria: undefined, tipo: undefined, q: "" })}
    />
  );
}
