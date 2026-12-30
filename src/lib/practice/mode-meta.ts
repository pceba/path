export type ModeId =
  | "consultoria"
  | "mercado"
  | "rentabilidad"
  | "fusiones"
  | "legal"
  | "startup"
  | "tecnicas"
  | "iadatos"
  | "comportamiento";

/** What the user picks first; "caso" has six variants, "tecnicas" has two, "comportamiento" one. */
export type FamilyId = "caso" | "tecnicas" | "comportamiento";

/** Minimal criterion metadata needed by history validation and trend charts. */
export type CriterionMeta = { id: string; label: string };

/** Full criterion definition including the rubric hint used in the feedback prompt. */
export type Criterion = CriterionMeta & { hint: string };

/** Lightweight metadata shipped in the initial setup bundle (no prompt strings or rubric hints). */
export type ModeMeta = {
  id: ModeId;
  family: FamilyId;
  title: string;
  /** Short label for the second "choose one" (case type); fits a 375 px segmented control. */
  short: string;
  /** The guide that explains the real process around this exercise. */
  guide: { label: string; href: string };
  /** One line for the picker. */
  summary: string;
  /** Prompt version: shown nowhere in the UI but kept in the transcript file for traceability. */
  promptVersion: string;
  /** Minimal rubric criteria (IDs and labels only). */
  rubric: readonly CriterionMeta[];
};

/** Full mode runtime object including system prompt and rubric hints. */
export type Mode = Omit<ModeMeta, "rubric"> & {
  system: string;
  /** Short rubric: the feedback scores exactly these. */
  rubric: readonly Criterion[];
};

/** The first user message of every session. The prompts know to open the exercise when they see it. */
export const START_MESSAGE = "[INICIO]";

export const MODE_META: readonly ModeMeta[] = [
  {
    id: "consultoria",
    family: "caso",
    short: "Libre",
    guide: { label: "Cómo es el proceso en consultoría", href: "/industrias/consultoria/proceso" },
    title: "Caso de consultoría",
    summary: "El entrevistador lleva el caso: estructura, cálculo y recomendación.",
    promptVersion: "consultoria.v1",
    rubric: [
      { id: "estructura", label: "Estructura" },
      { id: "calculo", label: "Cálculo" },
      { id: "sintesis", label: "Síntesis" },
      { id: "comunicacion", label: "Comunicación" },
    ],
  },
  {
    id: "mercado",
    family: "caso",
    short: "Mercado",
    guide: {
      label: "Una estimación de mercado paso a paso",
      href: "/industrias/consultoria/ejercicio",
    },
    title: "Caso de estimación de mercado",
    summary: "¿Cuánto vale este mercado? Segmentas, eliges supuestos y compruebas el resultado.",
    promptVersion: "mercado.v1",
    rubric: [
      { id: "estructura", label: "Estructura" },
      { id: "supuestos", label: "Supuestos" },
      { id: "calculo", label: "Cálculo" },
      { id: "contraste", label: "Contraste" },
    ],
  },
  {
    id: "rentabilidad",
    family: "caso",
    short: "Beneficio",
    guide: { label: "Cómo es el proceso en consultoría", href: "/industrias/consultoria/proceso" },
    title: "Caso de rentabilidad",
    summary: "El beneficio de una empresa ha caído: encuentras la causa y recomiendas qué hacer.",
    promptVersion: "rentabilidad.v1",
    rubric: [
      { id: "diagnostico", label: "Diagnóstico" },
      { id: "hipotesis", label: "Hipótesis" },
      { id: "calculo", label: "Cálculo" },
      { id: "recomendacion", label: "Recomendación" },
    ],
  },
  {
    id: "fusiones",
    family: "caso",
    short: "M&A",
    guide: {
      label: "Cómo funciona la banca de inversión",
      href: "/industrias/banca-de-inversion/como-funciona",
    },
    title: "Caso de compra de una empresa (M&A)",
    summary: "Una empresa quiere comprar otra: lógica, valoración sencilla, riesgos y decisión.",
    promptVersion: "fusiones.v1",
    rubric: [
      { id: "logica", label: "Lógica estratégica" },
      { id: "valoracion", label: "Valoración" },
      { id: "riesgos", label: "Riesgos e integración" },
      { id: "recomendacion", label: "Recomendación" },
    ],
  },
  {
    id: "legal",
    family: "caso",
    short: "Legal",
    guide: {
      label: "Cómo es el proceso en Big Law",
      href: "/industrias/big-law/proceso",
    },
    title: "Caso mercantil y legal (Big Law)",
    summary:
      "Hallazgos de due diligence, cláusulas clave y protección contractual para tu cliente.",
    promptVersion: "legal.v1",
    rubric: [
      { id: "encuadre", label: "Encuadre jurídico" },
      { id: "priorizacion", label: "Priorización de riesgos" },
      { id: "remedios", label: "Remedios contractuales" },
      { id: "recomendacion", label: "Recomendación ejecutiva" },
    ],
  },
  {
    id: "startup",
    family: "caso",
    short: "Startup",
    guide: {
      label: "Cómo es el proceso en emprendimiento",
      href: "/industrias/emprendimiento/proceso",
    },
    title: "Caso de startup y crecimiento",
    summary: "Economía unitaria, retención, runway y prioridades con recursos limitados.",
    promptVersion: "startup.v1",
    rubric: [
      { id: "foco", label: "Foco e hipótesis" },
      { id: "metricas", label: "Economía unitaria" },
      { id: "distribucion", label: "Producto y distribución" },
      { id: "priorizacion", label: "Plan y priorización" },
    ],
  },
  {
    id: "tecnicas",
    family: "tecnicas",
    short: "Finanzas",
    guide: {
      label: "Cómo funciona la banca de inversión",
      href: "/industrias/banca-de-inversion/como-funciona",
    },
    title: "Técnicas de finanzas",
    summary: "Contabilidad, valoración y bases de un LBO, de menos a más difícil.",
    promptVersion: "tecnicas.v1",
    rubric: [
      { id: "precision", label: "Precisión técnica" },
      { id: "razonamiento", label: "Razonamiento" },
      { id: "claridad", label: "Claridad" },
      { id: "honestidad", label: "Honestidad" },
    ],
  },
  {
    id: "iadatos",
    family: "tecnicas",
    short: "IA y Datos",
    guide: {
      label: "Cómo es el proceso en inteligencia artificial",
      href: "/industrias/inteligencia-artificial/proceso",
    },
    title: "Técnicas de IA y Datos",
    summary: "Experimentación A/B, evaluación de modelos, SQL, RAG y sistemas de IA en producción.",
    promptVersion: "iadatos.v1",
    rubric: [
      { id: "rigor", label: "Rigor estadístico y ML" },
      { id: "diseno", label: "Diseño de sistema" },
      { id: "negocio", label: "Criterio de negocio" },
      { id: "comunicacion", label: "Claridad y honestidad" },
    ],
  },
  {
    id: "comportamiento",
    family: "comportamiento",
    short: "Comportamiento",
    guide: { label: "Cómo es el proceso en consultoría", href: "/industrias/consultoria/proceso" },
    title: "Comportamiento (STAR)",
    summary: "Preguntas de equipo, conflicto, fracaso e iniciativa con el método STAR.",
    promptVersion: "comportamiento.v1",
    rubric: [
      { id: "situacion", label: "Situación y tarea" },
      { id: "accion", label: "Acción propia" },
      { id: "resultado", label: "Resultado" },
      { id: "reflexion", label: "Reflexión" },
    ],
  },
];

export const FAMILIES: readonly { id: FamilyId; label: string }[] = [
  { id: "caso", label: "Caso" },
  { id: "tecnicas", label: "Técnicas" },
  { id: "comportamiento", label: "Comportamiento" },
];

/** The modes of one family, in menu order. */
export function modesOf(family: FamilyId): ModeMeta[] {
  return MODE_META.filter((m) => m.family === family);
}

export function getModeMeta(id: ModeId): ModeMeta {
  const mode = MODE_META.find((m) => m.id === id);
  if (!mode) throw new Error(`Unknown practice mode: ${id}`);
  return mode;
}
