import type { Metadata } from "next";
import { QuestionBank, type BankParams } from "@/components/question-bank/QuestionBank";
import { parseType } from "@/lib/question-bank/questions";
import { getIndustry } from "../../../../../content/catalog";

export const metadata: Metadata = {
  title: "Banco de preguntas",
  description:
    "Las preguntas de la Práctica con IA por industria y por tipo (caso, técnica, comportamiento), con los criterios de una buena respuesta y una vista para imprimir.",
};

type Search = Promise<Record<string, string | string[] | undefined>>;

/** First value of a query param, trimmed and capped (the page is public: never trust the length). */
function one(value: string | string[] | undefined): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v?.trim().slice(0, 80) || undefined;
}

/**
 * Filters live in the URL: `?industria=<slug>&tipo=<caso|tecnica|comportamiento>&q=<texto>`. An
 * unknown slug or type is ignored (the page shows the unfiltered bank), never an error.
 */
export default async function Page({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const params: BankParams = { industria: one(sp.industria), tipo: one(sp.tipo), q: one(sp.q) };
  return (
    <QuestionBank
      industry={params.industria ? getIndustry(params.industria) : undefined}
      type={parseType(params.tipo)}
      text={params.q ?? ""}
    />
  );
}
