"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { MODE_META, type ModeId } from "@/lib/practice/mode-meta";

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
 * Reads `?modo=` and `?industria=` inside a `<Suspense fallback={null}>` boundary so
 * `/preparacion/practica-ia` stays statically prerendered without remounting `PracticeApp` on
 * hydration.
 */
export function PracticeModeParamSync({ onResolve }: { onResolve: (mode: ModeId) => void }) {
  const searchParams = useSearchParams();
  const resolved = resolveInitialMode(searchParams.get("modo"), searchParams.get("industria"));

  useEffect(() => {
    if (resolved) onResolve(resolved);
  }, [resolved, onResolve]);

  return null;
}
