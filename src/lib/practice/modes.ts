import { COMPORTAMIENTO_V1 } from "./prompts/comportamiento.v1";
import { CONSULTORIA_V1 } from "./prompts/consultoria.v1";
import { FUSIONES_V1 } from "./prompts/fusiones.v1";
import { MERCADO_V1 } from "./prompts/mercado.v1";
import { RENTABILIDAD_V1 } from "./prompts/rentabilidad.v1";
import { TECNICAS_V1 } from "./prompts/tecnicas.v1";

export type ModeId =
  "consultoria" | "mercado" | "rentabilidad" | "fusiones" | "tecnicas" | "comportamiento";

/** What the user picks first; "caso" has four variants, the others one each. */
export type FamilyId = "caso" | "tecnicas" | "comportamiento";

export type Criterion = { id: string; label: string; hint: string };

export type Mode = {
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
  system: string;
  /** Short rubric: the feedback scores exactly these. */
  rubric: readonly Criterion[];
};

/** The first user message of every session. The prompts know to open the exercise when they see it. */
export const START_MESSAGE = "[INICIO]";

export const MODES: readonly Mode[] = [
  {
    id: "consultoria",
    family: "caso",
    short: "Libre",
    guide: { label: "Cómo es el proceso en consultoría", href: "/industrias/consultoria/proceso" },
    title: "Caso de consultoría",
    summary: "El entrevistador lleva el caso: estructura, cálculo y recomendación.",
    promptVersion: "consultoria.v1",
    system: CONSULTORIA_V1,
    rubric: [
      {
        id: "estructura",
        label: "Estructura",
        hint: "Aclara el objetivo y ordena el problema en bloques claros.",
      },
      {
        id: "calculo",
        label: "Cálculo",
        hint: "Hace las cuentas con orden, comprueba órdenes de magnitud.",
      },
      {
        id: "sintesis",
        label: "Síntesis",
        hint: "Recomienda primero y justifica después, con riesgos.",
      },
      {
        id: "comunicacion",
        label: "Comunicación",
        hint: "Piensa en voz alta, es breve y se adapta a las pistas.",
      },
    ],
  },
  {
    id: "mercado",
    family: "caso",
    short: "Mercado",
    guide: {
      label: "Una estimación de mercado paso a paso",
      href: "/industrias/consultoria/caso-practico",
    },
    title: "Caso de estimación de mercado",
    summary: "¿Cuánto vale este mercado? Segmentas, eliges supuestos y compruebas el resultado.",
    promptVersion: "mercado.v1",
    system: MERCADO_V1,
    rubric: [
      {
        id: "estructura",
        label: "Estructura",
        hint: "Aclara qué mide y descompone el mercado en bloques que no se solapan.",
      },
      {
        id: "supuestos",
        label: "Supuestos",
        hint: "Los dice en voz alta, son razonables y redondea con criterio.",
      },
      {
        id: "calculo",
        label: "Cálculo",
        hint: "Hace las cuentas con orden y cuida las unidades.",
      },
      {
        id: "contraste",
        label: "Contraste",
        hint: "Comprueba el resultado por otra vía o con sentido común.",
      },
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
    system: RENTABILIDAD_V1,
    rubric: [
      {
        id: "diagnostico",
        label: "Diagnóstico",
        hint: "Separa ingresos y costes y baja hasta precio, volumen y mezcla.",
      },
      {
        id: "hipotesis",
        label: "Hipótesis",
        hint: "Prioriza y dice qué dato la confirmaría o la descartaría.",
      },
      {
        id: "calculo",
        label: "Cálculo",
        hint: "Cuantifica el efecto con las cifras que le dan.",
      },
      {
        id: "recomendacion",
        label: "Recomendación",
        hint: "Responde primero, justifica después y nombra riesgos.",
      },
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
    system: FUSIONES_V1,
    rubric: [
      {
        id: "logica",
        label: "Lógica estratégica",
        hint: "Explica por qué comprar y qué sinergias de ingresos y costes cabría esperar.",
      },
      {
        id: "valoracion",
        label: "Valoración",
        hint: "Justifica un rango razonable con un método sencillo.",
      },
      {
        id: "riesgos",
        label: "Riesgos e integración",
        hint: "Nombra lo que puede salir mal y cómo lo reduciría.",
      },
      {
        id: "recomendacion",
        label: "Recomendación",
        hint: "Decide comprar o no, a qué precio máximo y con qué condiciones.",
      },
    ],
  },
  {
    id: "tecnicas",
    family: "tecnicas",
    short: "Técnicas",
    guide: {
      label: "Cómo funciona la banca de inversión",
      href: "/industrias/banca-de-inversion/como-funciona",
    },
    title: "Técnicas de finanzas",
    summary: "Contabilidad, valoración y bases de un LBO, de menos a más difícil.",
    promptVersion: "tecnicas.v1",
    system: TECNICAS_V1,
    rubric: [
      {
        id: "precision",
        label: "Precisión técnica",
        hint: "Los conceptos y las relaciones entre estados son correctos.",
      },
      {
        id: "razonamiento",
        label: "Razonamiento",
        hint: "Explica el porqué y llega a la respuesta paso a paso.",
      },
      { id: "claridad", label: "Claridad", hint: "Define los términos y responde sin rodeos." },
      {
        id: "honestidad",
        label: "Honestidad",
        hint: "Dice lo que no sabe y razona desde ahí en vez de inventar.",
      },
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
    system: COMPORTAMIENTO_V1,
    rubric: [
      {
        id: "situacion",
        label: "Situación y tarea",
        hint: "Da contexto justo y deja claro qué se esperaba de él o ella.",
      },
      {
        id: "accion",
        label: "Acción propia",
        hint: "Cuenta lo que hizo personalmente, no solo lo que hizo el grupo.",
      },
      {
        id: "resultado",
        label: "Resultado",
        hint: "Cierra con un resultado concreto y comprobable.",
      },
      {
        id: "reflexion",
        label: "Reflexión",
        hint: "Extrae un aprendizaje creíble y coherente con su historia.",
      },
    ],
  },
];

export const FAMILIES: readonly { id: FamilyId; label: string }[] = [
  { id: "caso", label: "Caso" },
  { id: "tecnicas", label: "Técnicas" },
  { id: "comportamiento", label: "Comportamiento" },
];

/** The modes of one family, in menu order. */
export function modesOf(family: FamilyId): Mode[] {
  return MODES.filter((m) => m.family === family);
}

export function getMode(id: ModeId): Mode {
  const mode = MODES.find((m) => m.id === id);
  if (!mode) throw new Error(`Unknown practice mode: ${id}`);
  return mode;
}
