"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { MODE_META, type ModeId } from "@/lib/practice/mode-meta";
import type { SelectedQuestion } from "./PracticeApp";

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
export function resolveInitialMode(
  modo: string | null | undefined,
  industria: string | null | undefined,
): ModeId | undefined {
  const direct = MODE_META.find((m) => m.id === modo)?.id;
  if (direct) return direct;
  if (!industria) return undefined;
  const mapped = INDUSTRY_MODE[industria];
  return mapped ? MODE_META.find((m) => m.id === mapped)?.id : undefined;
}

/**
 * Reads `?pregunta=`, `?modo=`, and `?industria=` inside a `<Suspense fallback={null}>` boundary
 * so `/preparacion/practica-ia` stays statically prerendered without remounting `PracticeApp` on
 * hydration. Dynamically imports the question bank only when `?pregunta=` is present so First Load
 * JS stays lean.
 */
export function PracticeModeParamSync({
  onResolve,
  onResolveQuestion,
}: {
  onResolve: (mode: ModeId) => void;
  onResolveQuestion: (question: SelectedQuestion) => void;
}) {
  const searchParams = useSearchParams();
  const pregunta = searchParams.get("pregunta");
  const resolved = resolveInitialMode(searchParams.get("modo"), searchParams.get("industria"));

  useEffect(() => {
    let cancelled = false;
    if (pregunta) {
      void import("@/lib/question-bank/question-data").then(({ findQuestion }) => {
        if (cancelled) return;
        const found = findQuestion(pregunta);
        if (found) {
          onResolveQuestion({
            id: found.id,
            topic: found.topic,
            text: found.text,
            mode: found.mode,
          });
          return;
        }
        if (resolved) onResolve(resolved);
      });
    } else if (resolved) {
      onResolve(resolved);
    }
    return () => {
      cancelled = true;
    };
  }, [pregunta, resolved, onResolve, onResolveQuestion]);

  return null;
}
