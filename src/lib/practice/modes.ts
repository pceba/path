import { COMPORTAMIENTO_V1 } from "./prompts/comportamiento.v1";
import { CONSULTORIA_V1 } from "./prompts/consultoria.v1";
import { FUSIONES_V1 } from "./prompts/fusiones.v1";
import { IADATOS_V1 } from "./prompts/iadatos.v1";
import { LEGAL_V1 } from "./prompts/legal.v1";
import { MERCADO_V1 } from "./prompts/mercado.v1";
import { RENTABILIDAD_V1 } from "./prompts/rentabilidad.v1";
import { STARTUP_V1 } from "./prompts/startup.v1";
import { TECNICAS_V1 } from "./prompts/tecnicas.v1";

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
      href: "/industrias/consultoria/ejercicio",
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
    system: LEGAL_V1,
    rubric: [
      {
        id: "encuadre",
        label: "Encuadre jurídico",
        hint: "Identifica los problemas legales clave y su impacto comercial para el cliente.",
      },
      {
        id: "priorizacion",
        label: "Priorización de riesgos",
        hint: "Distingue los riesgos críticos de los secundarios y cuantifica su relevancia.",
      },
      {
        id: "remedios",
        label: "Remedios contractuales",
        hint: "Propone mecanismos concretos (condiciones suspensivas, indemnidades, precio o escrow).",
      },
      {
        id: "recomendacion",
        label: "Recomendación ejecutiva",
        hint: "Comunica un criterio claro y accionable para la negociación sin rodeos.",
      },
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
    system: STARTUP_V1,
    rubric: [
      {
        id: "foco",
        label: "Foco e hipótesis",
        hint: "Aísla el cuello de botella principal y define qué hipótesis validar primero.",
      },
      {
        id: "metricas",
        label: "Economía unitaria",
        hint: "Maneja con orden margen bruto, LTV/CAC, payback, retención y runway.",
      },
      {
        id: "distribucion",
        label: "Producto y distribución",
        hint: "Propone canales y palancas realistas para adquirir y retener clientes.",
      },
      {
        id: "priorizacion",
        label: "Plan y priorización",
        hint: "Elige qué hacer en 90 días, qué descartar y qué señal cambia la decisión.",
      },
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
    system: IADATOS_V1,
    rubric: [
      {
        id: "rigor",
        label: "Rigor estadístico y ML",
        hint: "Usa bien métricas, validación, experimentos y detecta sesgos o fugas de datos.",
      },
      {
        id: "diseno",
        label: "Diseño de sistema",
        hint: "Conecta arquitectura, datos, latencia, coste y casos de fallo en producción.",
      },
      {
        id: "negocio",
        label: "Criterio de negocio",
        hint: "Traduce decisiones técnicas y umbrales a impacto económico y de usuario.",
      },
      {
        id: "comunicacion",
        label: "Claridad y honestidad",
        hint: "Explica con sencillez, reconoce límites y razona en voz alta sin inventar.",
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
