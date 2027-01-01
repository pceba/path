import type { IndustrySlug } from "../../../content/catalog-meta";
import type { ClientBankQuestion } from "./helpers";

export type BankQuestion = ClientBankQuestion & {
  /** Where the question comes from, for the page's «De dónde salen» note and the tests. */
  origin: { file: string; snippet: string };
};

const CONSULTING: readonly IndustrySlug[] = ["consultoria"];
const DEAL_SIDE: readonly IndustrySlug[] = ["banca-de-inversion", "private-equity"];
const AI_DATA: readonly IndustrySlug[] = ["inteligencia-artificial", "data-science"];
const BIG_LAW: readonly IndustrySlug[] = ["big-law"];
const STARTUP: readonly IndustrySlug[] = ["emprendimiento"];

/**
 * Lightweight question list (no runtime imports of `demo.ts` or `modes.ts`).
 *
 * The 7 demo opening strings are inlined verbatim from `src/lib/practice/demos/*` so client
 * deep links (`?pregunta=`) do not pull full demo transcripts or LLM system prompts.
 * `questions.test.ts` checks verbatim parity against `DEMO`.
 */
export const QUESTIONS: readonly BankQuestion[] = [
  // Cases: the opening of each demo, which is the case the interviewer starts with.
  {
    id: "caso-rentabilidad-panaderias",
    type: "caso",
    mode: "consultoria",
    topic: "Caso libre: beneficio que cae",
    text: "Caso ficticio: una cadena de panaderías de barrio con 40 tiendas en Andalucía ha visto caer su beneficio un 15 % en dos años. El dueño te pide ayuda. Antes de nada: ¿qué preguntas me harías y cómo ordenarías el problema?",
    industries: CONSULTING,
    fictional: true,
    origin: { file: "demo.ts", snippet: "cadena de panaderías de barrio" },
  },
  {
    id: "caso-mercado-bicicletas",
    type: "caso",
    mode: "mercado",
    topic: "Estimación de mercado",
    text: "Caso ficticio: ¿cuántas bicicletas eléctricas se venden al año en una ciudad española de un millón de habitantes? Antes de calcular: ¿qué quieres medir exactamente y cómo lo descompondrías?",
    industries: CONSULTING,
    fictional: true,
    origin: { file: "demo.ts", snippet: "bicicletas eléctricas" },
  },
  {
    id: "caso-rentabilidad-gimnasios",
    type: "caso",
    mode: "rentabilidad",
    topic: "Rentabilidad",
    text: "Caso ficticio: una cadena de gimnasios de barrio ha pasado de ganar 4 millones a ganar 2,5 en tres años. La dirección no sabe por qué. ¿Cómo ordenarías el problema antes de pedir datos?",
    industries: CONSULTING,
    fictional: true,
    origin: { file: "demo.ts", snippet: "cadena de gimnasios de barrio" },
  },
  {
    id: "caso-fusiones-distribuidora",
    type: "caso",
    mode: "fusiones",
    topic: "Compra de una empresa (M&A)",
    text: "Caso ficticio: una distribuidora de alimentación regional quiere comprar una cadena de tiendas online más pequeña, también inventada. Te piden opinión. ¿Por qué podría tener sentido comprar y no crecer por su cuenta?",
    industries: ["banca-de-inversion"],
    fictional: true,
    origin: { file: "demo.ts", snippet: "distribuidora de alimentación regional" },
  },
  {
    id: "caso-legal-due-diligence",
    type: "caso",
    mode: "legal",
    topic: "Due diligence y cambio de control",
    text: "Caso ficticio: asesoras al comprador de una empresa industrial española valorada en 30 millones. En la due diligence legal aparecen dos hallazgos: tres contratos que suman el 40 % de las ventas tienen cláusula de cambio de control y existe una contingencia laboral estimada en 1,5 millones. ¿Cómo ordenarías los riesgos y qué plantearías primero al cliente?",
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
    text: "Caso ficticio: te incorporas a una startup B2B de software con 12 meses de runway y 60.000 euros de ingresos mensuales recurrentes. Crece bien en captación de pymes, pero la retención a seis meses es del 65 % y el payback del CAC sube a 16 meses. ¿Qué problema atacarías primero y qué datos pedirías?",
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
    text: "Escenario ficticio: un comercio online quiere desplegar un modelo para detectar pedidos fraudulentos. Cada fraude sin detectar cuesta 400 euros y revisar una alerta manualmente cuesta 15 euros. ¿Qué métrica priorizarías al fijar el umbral y por qué?",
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

/** Finds a question in the bank by its stable `id`, or `undefined` when missing. */
export function findQuestion(id: string | undefined): BankQuestion | undefined {
  if (!id) return undefined;
  return QUESTIONS.find((q) => q.id === id);
}
