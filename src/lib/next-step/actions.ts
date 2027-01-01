import { ROUTES } from "@/components/ui/site-data";

/** One concrete thing to do next: a link plus a line saying why. */
export type NextAction = {
  href: string;
  label: string;
  text: string;
};

/** The most actions the band ever shows. */
export const MAX_ACTIONS = 2;

/**
 * Deduplicates actions by `href` (preserving first occurrence) and caps the result at
 * `MAX_ACTIONS`.
 */
export function normalizeNextActions(actions: readonly NextAction[]): NextAction[] {
  const seen = new Set<string>();
  const result: NextAction[] = [];
  for (const action of actions) {
    if (seen.has(action.href)) continue;
    seen.add(action.href);
    result.push(action);
    if (result.length >= MAX_ACTIONS) break;
  }
  return result;
}

/**
 * Reusable action presets for `<NextStepBand />`. Every preset points to a live, indexable
 * destination (never a `noindex` under-construction stub).
 */
export const NEXT_STEP_ACTIONS = {
  diagnostic: {
    href: ROUTES.diagnostic,
    label: "Hacer el diagnóstico",
    text: "Ocho preguntas para ordenar las industrias según tú.",
  },
  offers: {
    href: ROUTES.offers,
    label: "Ver ofertas",
    text: "Prácticas y puestos junior de fuentes oficiales.",
  },
  fit: {
    href: ROUTES.fit,
    label: "Comprobar tu encaje",
    text: "Tu CV frente a industrias y ofertas, sin salir del navegador.",
  },
  alerts: {
    href: ROUTES.alerts,
    label: "Activar alertas",
    text: "Un aviso por email cuando salgan ofertas nuevas.",
  },
  tracker: {
    href: ROUTES.tracker,
    label: "Abrir candidaturas",
    text: "Sigue cada solicitud, de guardada a oferta.",
  },
  cvReview: {
    href: ROUTES.cvReview,
    label: "Revisar tu CV",
    text: "Comentarios sección a sección con tu propia clave.",
  },
  exercises: {
    href: ROUTES.exercises,
    label: "Hacer un ejercicio sin IA",
    text: "Practica sin cuenta ni clave.",
  },
  questionBank: {
    href: ROUTES.questionBank,
    label: "Abrir el banco de preguntas",
    text: "Preguntas tipo y rúbrica imprimible.",
  },
  practiceAi: {
    href: ROUTES.practiceAi,
    label: "Practicar con IA",
    text: "Entrevistas simuladas con tu propia clave.",
  },
  associations: {
    href: ROUTES.associations,
    label: "Ver asociaciones",
    text: "Clubes universitarios y comunidades abiertas.",
  },
  calendar: {
    href: ROUTES.calendar,
    label: "Ver el calendario",
    text: "Cuándo abre cada programa.",
  },
  prep: {
    href: ROUTES.prep,
    label: "Ir a Preparación",
    text: "Guías, ejercicios y práctica para tu próximo proceso.",
  },
  industriesMap: {
    href: ROUTES.industries,
    label: "Explorar las industrias",
    text: "Compáralas lado a lado.",
  },
  community: {
    href: ROUTES.community,
    label: "Volver a Comunidad",
    text: "Asociaciones, Reto Path y colaboraciones.",
  },
} as const satisfies Record<string, NextAction>;
