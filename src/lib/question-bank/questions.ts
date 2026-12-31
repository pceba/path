import type { IndustrySlug } from "../../../content/catalog";
import { DEMO } from "../practice/demo";
import { getMode, type Criterion, type ModeId } from "../practice/modes";

/**
 * The question bank: the questions the Práctica con IA interviewers ask, written as a list.
 *
 * Nothing here is a new claim. A question is either the opening of a practice demo
 * (`src/lib/practice/demo.ts`) or one of the topics the interview prompts name
 * (`src/lib/practice/prompts/*`), put as a question. There are no model answers: what "a good
 * answer covers" is the rubric the practice feedback already scores, read from `modes.ts`.
 * `questions.test.ts` checks that every question still matches its source, so the bank cannot
 * drift from the practice tool.
 */

export type QuestionType = "caso" | "tecnica" | "comportamiento";

export const QUESTION_TYPES: readonly { id: QuestionType; label: string; plural: string }[] = [
  { id: "caso", label: "Caso", plural: "Casos" },
  { id: "tecnica", label: "Técnica", plural: "Técnicas" },
  { id: "comportamiento", label: "Comportamiento", plural: "Comportamiento" },
];

export type BankQuestion = {
  /** Stable, URL-safe id (also the anchor of the question on the page). */
  id: string;
  type: QuestionType;
  /** The practice exercise that asks it; its rubric is the question's rubric. */
  mode: ModeId;
  /** Short label of what the question is about. */
  topic: string;
  /** The question as the interviewer would ask it. */
  text: string;
  /**
   * Industries whose process includes this kind of question. An empty list means any industry
   * (behavioural questions): it shows under every industry filter.
   */
  industries: readonly IndustrySlug[];
  /** The case and its numbers are invented (every `caso`, and techniques with figures). */
  fictional: boolean;
  /** Where the question comes from, for the page's «De dónde salen» note and the tests. */
  origin: { file: string; snippet: string };
};

/** The opening message of a practice demo: the first thing the interviewer says. */
function demoOpening(mode: ModeId): string {
  const first = DEMO[mode][0];
  if (!first || first.role !== "assistant") throw new Error(`No demo opening for ${mode}`);
  return first.content;
}

const CONSULTING: readonly IndustrySlug[] = ["consultoria"];
const DEAL_SIDE: readonly IndustrySlug[] = ["banca-de-inversion", "private-equity"];
const AI_DATA: readonly IndustrySlug[] = ["inteligencia-artificial", "data-science"];
const BIG_LAW: readonly IndustrySlug[] = ["big-law"];
const STARTUP: readonly IndustrySlug[] = ["emprendimiento"];

export const QUESTIONS: readonly BankQuestion[] = [
  // Cases: the opening of each demo, which is the case the interviewer starts with.
  {
    id: "caso-rentabilidad-panaderias",
    type: "caso",
    mode: "consultoria",
    topic: "Caso libre: beneficio que cae",
    text: demoOpening("consultoria"),
    industries: CONSULTING,
    fictional: true,
    origin: { file: "demo.ts", snippet: "cadena de panaderías de barrio" },
  },
  {
    id: "caso-mercado-bicicletas",
    type: "caso",
    mode: "mercado",
    topic: "Estimación de mercado",
    text: demoOpening("mercado"),
    industries: CONSULTING,
    fictional: true,
    origin: { file: "demo.ts", snippet: "bicicletas eléctricas" },
  },
  {
    id: "caso-rentabilidad-gimnasios",
    type: "caso",
    mode: "rentabilidad",
    topic: "Rentabilidad",
    text: demoOpening("rentabilidad"),
    industries: CONSULTING,
    fictional: true,
    origin: { file: "demo.ts", snippet: "cadena de gimnasios de barrio" },
  },
  {
    id: "caso-fusiones-distribuidora",
    type: "caso",
    mode: "fusiones",
    topic: "Compra de una empresa (M&A)",
    text: demoOpening("fusiones"),
    industries: ["banca-de-inversion"],
    fictional: true,
    origin: { file: "demo.ts", snippet: "distribuidora de alimentación regional" },
  },
  {
    id: "caso-legal-due-diligence",
    type: "caso",
    mode: "legal",
    topic: "Due diligence y cambio de control",
    text: demoOpening("legal"),
    industries: BIG_LAW,
    fictional: true,
    origin: { file: "demo.ts", snippet: "tres contratos que suman el 40 % de las ventas" },
  },
  {
    id: "caso-legal-remedios",
    type: "caso",
    mode: "legal",
    topic: "Remedios contractuales (SPA)",
    text: "En una compraventa de empresa, ¿cuándo proteges al comprador con manifestaciones y garantías, cuándo con una indemnidad específica y cuándo con una condición suspensiva?",
    industries: BIG_LAW,
    fictional: false,
    origin: {
      file: "prompts/legal.v1.ts",
      snippet: "manifestaciones y garantías frente a indemnidades específicas",
    },
  },
  {
    id: "caso-startup-retencion",
    type: "caso",
    mode: "startup",
    topic: "Retención y runway en startup",
    text: demoOpening("startup"),
    industries: STARTUP,
    fictional: true,
    origin: { file: "demo.ts", snippet: "retención a seis meses es del 65 %" },
  },
  {
    id: "caso-startup-economia-unitaria",
    type: "caso",
    mode: "startup",
    topic: "Economía unitaria y caja",
    text: "¿Cómo evalúas si una startup debe acelerar adquisición o frenar el gasto mirando economía unitaria, relación LTV/CAC, payback y runway?",
    industries: STARTUP,
    fictional: false,
    origin: {
      file: "prompts/startup.v1.ts",
      snippet: "economía unitaria, relación LTV/CAC y payback",
    },
  },

  // Techniques: the three topics of the technical prompt, from easiest to hardest.
  {
    id: "tecnica-estados",
    type: "tecnica",
    mode: "tecnicas",
    topic: "Contabilidad",
    text: "¿Cómo se relacionan la cuenta de resultados, el balance y el flujo de caja?",
    industries: DEAL_SIDE,
    fictional: false,
    origin: {
      file: "prompts/tecnicas.v1.ts",
      snippet: "cómo se relacionan la cuenta de resultados",
    },
  },
  {
    id: "tecnica-maquina",
    type: "tecnica",
    mode: "tecnicas",
    topic: "Contabilidad",
    text: "Una empresa compra una máquina por 100 al contado y la amortiza en 5 años. ¿Cómo afecta al balance y a la cuenta de resultados en el primer año?",
    industries: DEAL_SIDE,
    fictional: true,
    origin: { file: "demo.ts", snippet: "compra una máquina por 100 al contado" },
  },
  {
    id: "tecnica-partidas",
    type: "tecnica",
    mode: "tecnicas",
    topic: "Contabilidad",
    text: "Si cambia una partida, como la amortización, la deuda o el capex, ¿qué pasa con cada uno de los tres estados?",
    industries: DEAL_SIDE,
    fictional: false,
    origin: { file: "prompts/tecnicas.v1.ts", snippet: "si cambia una partida" },
  },
  {
    id: "tecnica-puente",
    type: "tecnica",
    mode: "tecnicas",
    topic: "Valoración",
    text: "¿Cómo pasas del valor de empresa al valor del capital?",
    industries: DEAL_SIDE,
    fictional: false,
    origin: {
      file: "prompts/tecnicas.v1.ts",
      snippet: "del valor de empresa al valor del capital",
    },
  },
  {
    id: "tecnica-multiplos",
    type: "tecnica",
    mode: "tecnicas",
    topic: "Valoración",
    text: "¿Qué múltiplos se usan habitualmente para valorar una empresa y cuándo usarías cada uno?",
    industries: DEAL_SIDE,
    fictional: false,
    origin: { file: "prompts/tecnicas.v1.ts", snippet: "múltiplos habituales y cuándo usarlos" },
  },
  {
    id: "tecnica-dcf",
    type: "tecnica",
    mode: "tecnicas",
    topic: "Valoración",
    text: "¿En qué consiste un DCF y qué mueve el WACC?",
    industries: DEAL_SIDE,
    fictional: false,
    origin: { file: "prompts/tecnicas.v1.ts", snippet: "idea de un DCF y qué mueve el WACC" },
  },
  {
    id: "tecnica-lbo-retorno",
    type: "tecnica",
    mode: "tecnicas",
    topic: "Bases de un LBO",
    text: "En un LBO, ¿de dónde sale el retorno?",
    industries: DEAL_SIDE,
    fictional: false,
    origin: { file: "prompts/tecnicas.v1.ts", snippet: "de dónde sale el retorno" },
  },
  {
    id: "tecnica-lbo-deuda",
    type: "tecnica",
    mode: "tecnicas",
    topic: "Bases de un LBO",
    text: "¿Qué hace atractiva una compañía para un fondo y qué límites pone la deuda?",
    industries: DEAL_SIDE,
    fictional: false,
    origin: {
      file: "prompts/tecnicas.v1.ts",
      snippet: "qué hace atractiva una compañía para un fondo",
    },
  },

  // Techniques for AI & Data Science: derived verbatim from demo.ts and prompts/iadatos.v1.ts.
  {
    id: "tecnica-ia-fraude-umbral",
    type: "tecnica",
    mode: "iadatos",
    topic: "Evaluación y umbrales",
    text: demoOpening("iadatos"),
    industries: AI_DATA,
    fictional: true,
    origin: { file: "demo.ts", snippet: "modelo para detectar pedidos fraudulentos" },
  },
  {
    id: "tecnica-datos-ab-test",
    type: "tecnica",
    mode: "iadatos",
    topic: "Experimentación A/B",
    text: "¿Cómo diseñarías un experimento A/B desde cero y qué métricas guarda vigilarías antes de tomar una decisión?",
    industries: AI_DATA,
    fictional: false,
    origin: {
      file: "prompts/iadatos.v1.ts",
      snippet: "diseño de un experimento A/B y métricas guarda",
    },
  },
  {
    id: "tecnica-ia-validacion",
    type: "tecnica",
    mode: "iadatos",
    topic: "Modelización y validación",
    text: "¿Qué diferencia hay entre sobreajuste y fuga de datos, y por qué la validación temporal importa en producción?",
    industries: AI_DATA,
    fictional: false,
    origin: {
      file: "prompts/iadatos.v1.ts",
      snippet: "sobreajuste, fuga de datos y validación temporal",
    },
  },
  {
    id: "tecnica-ia-rag-finetuning",
    type: "tecnica",
    mode: "iadatos",
    topic: "Sistemas con LLM",
    text: "¿Cuándo elegirías RAG frente a ajuste fino en un sistema con LLM, y cómo evaluarías su calidad, latencia y coste?",
    industries: AI_DATA,
    fictional: false,
    origin: {
      file: "prompts/iadatos.v1.ts",
      snippet: "cuándo elegir RAG frente a ajuste fino",
    },
  },

  // Behavioural: the seven topics of the behavioural prompt. They fit any industry.
  {
    id: "comportamiento-equipo",
    type: "comportamiento",
    mode: "comportamiento",
    topic: "Trabajo en equipo",
    text: "Cuéntame una situación en la que trabajaste en equipo para conseguir un resultado. ¿Qué hiciste tú en concreto?",
    industries: [],
    fictional: false,
    origin: { file: "prompts/comportamiento.v1.ts", snippet: "trabajo en equipo" },
  },
  {
    id: "comportamiento-liderazgo",
    type: "comportamiento",
    mode: "comportamiento",
    topic: "Liderazgo sin cargo",
    text: "Cuéntame una situación en la que lideraste a otras personas sin tener un cargo que lo respaldara.",
    industries: [],
    fictional: false,
    origin: { file: "prompts/comportamiento.v1.ts", snippet: "liderazgo sin cargo" },
  },
  {
    id: "comportamiento-conflicto",
    type: "comportamiento",
    mode: "comportamiento",
    topic: "Conflicto",
    text: "Cuéntame una situación en la que tuviste un desacuerdo serio en un trabajo en grupo.",
    industries: [],
    fictional: false,
    origin: { file: "demo.ts", snippet: "desacuerdo serio en un trabajo en grupo" },
  },
  {
    id: "comportamiento-fracaso",
    type: "comportamiento",
    mode: "comportamiento",
    topic: "Fracaso o error",
    text: "Cuéntame una situación en la que fracasaste o cometiste un error. ¿Qué cambiarías?",
    industries: [],
    fictional: false,
    origin: { file: "prompts/comportamiento.v1.ts", snippet: "fracaso o error" },
  },
  {
    id: "comportamiento-iniciativa",
    type: "comportamiento",
    mode: "comportamiento",
    topic: "Iniciativa",
    text: "Cuéntame una situación en la que tomaste la iniciativa sin que nadie te lo pidiera.",
    industries: [],
    fictional: false,
    origin: { file: "prompts/comportamiento.v1.ts", snippet: "iniciativa" },
  },
  {
    id: "comportamiento-plazos",
    type: "comportamiento",
    mode: "comportamiento",
    topic: "Presión de plazos",
    text: "Cuéntame una situación en la que tuviste que cumplir un plazo con mucha presión.",
    industries: [],
    fictional: false,
    origin: { file: "prompts/comportamiento.v1.ts", snippet: "presión de plazos" },
  },
  {
    id: "comportamiento-industria",
    type: "comportamiento",
    mode: "comportamiento",
    topic: "Por qué esta industria",
    text: "¿Por qué quieres trabajar en esta industria?",
    industries: [],
    fictional: false,
    origin: { file: "prompts/comportamiento.v1.ts", snippet: "por qué esta industria" },
  },
];

/** The rubric criteria that score a question: the ones its practice exercise gives feedback on. */
export function rubricOf(q: BankQuestion): readonly Criterion[] {
  return getMode(q.mode).rubric;
}

type BankFilter = {
  industry?: IndustrySlug;
  type?: QuestionType;
  /** Free text, matched against the topic and the question (accent and case insensitive). */
  text?: string;
};

/** Lower case without accents, so «tecnica» finds «técnica». */
export function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** The questions that match every given filter. A question for any industry matches every industry. */
export function filterQuestions(
  filter: BankFilter,
  questions: readonly BankQuestion[] = QUESTIONS,
): BankQuestion[] {
  const needle = filter.text ? fold(filter.text.trim()) : "";
  return questions.filter((q) => {
    if (filter.type && q.type !== filter.type) return false;
    if (filter.industry && q.industries.length > 0 && !q.industries.includes(filter.industry)) {
      return false;
    }
    if (needle && !fold(`${q.topic} ${q.text}`).includes(needle)) return false;
    return true;
  });
}

/** How many questions each type has under an industry filter (for the chip counts). */
export function countByType(industry?: IndustrySlug): Record<QuestionType, number> {
  const out: Record<QuestionType, number> = { caso: 0, tecnica: 0, comportamiento: 0 };
  for (const q of filterQuestions({ industry })) out[q.type] += 1;
  return out;
}

/** True when `industry` has at least one question of its own (not just the any-industry ones). */
export function hasOwnQuestions(industry: IndustrySlug): boolean {
  return QUESTIONS.some((q) => q.industries.includes(industry));
}

const TYPE_IDS = new Set<string>(QUESTION_TYPES.map((t) => t.id));
export function parseType(value: string | undefined): QuestionType | undefined {
  return value && TYPE_IDS.has(value) ? (value as QuestionType) : undefined;
}

/** Finds a question in the bank by its stable `id`, or `undefined` when missing. */
export function findQuestion(id: string | undefined): BankQuestion | undefined {
  if (!id) return undefined;
  return QUESTIONS.find((q) => q.id === id);
}

/** Where «Practicar con IA» goes, pre-selecting both the mode and the exact question. */
export function practiceHref(q: BankQuestion): string {
  return `/preparacion/practica-ia?${new URLSearchParams({ modo: q.mode, pregunta: q.id })}`;
}

/** Builds a bank URL from the active filters, leaving empty ones out. */
export function bankHref(
  base: string,
  f: { industria?: string; tipo?: string; q?: string },
): string {
  const p = new URLSearchParams();
  if (f.industria) p.set("industria", f.industria);
  if (f.tipo) p.set("tipo", f.tipo);
  if (f.q) p.set("q", f.q);
  const qs = p.toString();
  return qs ? `${base}?${qs}` : base;
}
