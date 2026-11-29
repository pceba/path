/**
 * Fictional data for the home's product windows. Everything here is invented and says so: names
 * are "Ejemplo" / "Ficticia", dates are relative words, never a real firm or a real calendar. The
 * renders that use it are the real primitives and the real pure logic of the tools (quiz scoring,
 * stage grouping), never their stores.
 */
import type { Industry } from "@/lib/generated/Industry";
import type { Application } from "@/lib/tracker/types";

/** The CV the visitor can analyse on the home. Same person as `e2e/fixtures/cv_lucia_ficticia.txt`. */
export const DEMO_CV = `LUCIA FICTICIA MARTIN
lucia.ficticia@example.com | Madrid

FORMACION
Grado en Economia, Universidad Imaginaria de Navarra (2021-2025)
Master en Finanzas Corporativas, Escuela de Negocios Inventada (2025-2026)

EXPERIENCIA
Becaria de analisis de datos, Empresa Ejemplo SL, Barcelona (verano 2025)
- Limpieza y analisis con SQL y Python (pandas); cuadros de mando en Power BI.
- Modelos de valoracion de empresas y DCF en Excel.

IDIOMAS
Ingles (C1, IELTS 7.5), Frances (B1), Espanol (nativo)
`;

/** Industries the visitor can pick in "Prueba Encaje aquí" (the ones the fictional postings cover). */
export const DEMO_INDUSTRIES: { value: Industry; label: string }[] = [
  { value: "consulting", label: "Consultoría" },
  { value: "investment-banking", label: "Banca de inversión" },
  { value: "data-science", label: "Data science" },
  { value: "big-law", label: "Big Law" },
  { value: "ai", label: "Roles de IA" },
];

/** One answer index per quiz question, for the Diagnóstico render (clamped to each question). */
export const DEMO_ANSWERS = [1, 0, 1, 0, 1, 0, 1, 0] as const;

const stamp = "2026-01-01T00:00:00Z";
function app(
  id: string,
  stage: Application["stage"],
  firm: string,
  role: string,
  industry: Industry,
  next_step: string | null,
): Application {
  return {
    id,
    stage,
    firm,
    role,
    industry,
    applied_on: null,
    next_step,
    next_step_on: null,
    url: null,
    notes: null,
    created_at: stamp,
    updated_at: stamp,
  };
}

/** Board for the Candidaturas render. Relative wording on purpose: no date to go stale. */
export const DEMO_APPLICATIONS: Application[] = [
  app("a1", "interes", "Consultora Ficticia", "Prácticas de verano", "consulting", "Cierra pronto"),
  app("a2", "interes", "Bufete Imaginario", "Prácticas de máster", "big-law", null),
  app("a3", "enviada", "Banca Inventada", "Analista junior", "investment-banking", "Enviada"),
  app("a4", "enviada", "Empresa Ejemplo", "Business analyst", "consulting", "Enviada"),
  app("a5", "entrevista", "Laboratorio IA", "Prácticas de datos", "ai", "Entrevista en 3 días"),
  app("a6", "oferta", "Consultora Ficticia", "Graduate", "consulting", "Responder en 1 semana"),
];
