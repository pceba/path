import { ROUTES } from "@/components/ui/site-data";

/** One concrete thing to do next: a link plus a line saying why. */
export type NextAction = { href: string; label: string; text: string };

/**
 * Chapters of an industry hub, in reading order (docs/design/product-map-neon.md §3). `ejercicio`
 * is the industry's own exercise; it is a chapter, but the band treats it as a destination.
 */
const CHAPTERS = [
  { slug: "como-funciona", title: "Cómo funciona" },
  { slug: "subsectores", title: "Subsectores" },
  { slug: "el-trabajo", title: "El trabajo" },
  { slug: "perfiles", title: "Perfiles" },
  { slug: "empresas", title: "Empresas" },
  { slug: "sueldos", title: "Sueldos" },
  { slug: "proceso", title: "Proceso de selección" },
  { slug: "ejercicio", title: "Ejercicio" },
  { slug: "recursos", title: "Recursos" },
  { slug: "personas", title: "Personas" },
] as const;

/**
 * The industries (slug → name). Kept here, not imported from `content/catalog`, because the
 * band ships in the client bundle of every public page and the catalog is large. A unit test
 * checks this list against the catalog.
 */
export const INDUSTRY_NAMES: Readonly<Record<string, string>> = {
  "banca-de-inversion": "Banca de inversión",
  consultoria: "Consultoría",
  "big-law": "Big Law",
  "private-equity": "Private equity",
  "data-science": "Data science",
  "inteligencia-artificial": "Inteligencia artificial",
  emprendimiento: "Emprendimiento",
};

/** The most actions the band ever shows. */
export const MAX_ACTIONS = 2;

const DIAGNOSTIC: NextAction = {
  href: ROUTES.diagnostic,
  label: "Hacer el diagnóstico",
  text: "Ocho preguntas para ordenar las industrias según tú.",
};
const CV_BLOCK: NextAction = {
  href: ROUTES.cvBlock,
  label: "Preparar tu CV y carta",
  text: "Guía, reglas por sector y plantillas.",
};
const OFFERS: NextAction = {
  href: ROUTES.offers,
  label: "Ver ofertas",
  text: "Prácticas y puestos junior de fuentes oficiales.",
};
const FIT: NextAction = {
  href: ROUTES.fit,
  label: "Comprobar tu encaje",
  text: "Tu CV frente a industrias y ofertas, sin salir del navegador.",
};
const ALERTS: NextAction = {
  href: ROUTES.alerts,
  label: "Activar alertas",
  text: "Un aviso por email cuando salgan ofertas nuevas.",
};
const TRACKER: NextAction = {
  href: ROUTES.tracker,
  label: "Abrir candidaturas",
  text: "Sigue cada solicitud, de guardada a oferta.",
};
const CV_REVIEW: NextAction = {
  href: ROUTES.cvReview,
  label: "Revisar tu CV",
  text: "Comentarios sección a sección con tu propia clave.",
};
const EXERCISES: NextAction = {
  href: ROUTES.exercises,
  label: "Hacer un ejercicio sin IA",
  text: "Practica sin cuenta ni clave.",
};
const QUESTION_BANK: NextAction = {
  href: ROUTES.questionBank,
  label: "Abrir el banco de preguntas",
  text: "Preguntas tipo y rúbrica imprimible.",
};
const PRACTICE_AI: NextAction = {
  href: ROUTES.practiceAi,
  label: "Practicar con IA",
  text: "Entrevistas simuladas con tu propia clave.",
};
const PEER_PRACTICE: NextAction = {
  href: ROUTES.peerPractice,
  label: "Buscar pareja de práctica",
  text: "Ensaya con otra persona. Solo para mayores de 18.",
};
const ASSOCIATIONS: NextAction = {
  href: ROUTES.associations,
  label: "Ver asociaciones",
  text: "Clubes universitarios y comunidades abiertas.",
};
const EVENTS: NextAction = {
  href: ROUTES.events,
  label: "Ver eventos",
  text: "Ferias, open days y hackathons.",
};
const CALENDAR: NextAction = {
  href: ROUTES.calendar,
  label: "Ver el calendario",
  text: "Cuándo abre cada programa.",
};
const PREP: NextAction = {
  href: ROUTES.prep,
  label: "Ir a Preparación",
  text: "Guías, ejercicios y práctica para tu próximo proceso.",
};
const INDUSTRIES_MAP: NextAction = {
  href: ROUTES.industries,
  label: "Explorar las industrias",
  text: "Compáralas lado a lado.",
};

type Params = Record<string, string>;
type Entry = { pattern: string; actions: NextAction[] | ((params: Params) => NextAction[]) };

/** Normalises a pathname: no query or hash, no trailing slash, `/` stays `/`. */
function clean(pathname: string): string {
  const path = pathname.split(/[?#]/)[0] ?? "";
  return path.length > 1 ? path.replace(/\/+$/, "") : path || "/";
}

/** Matches `/a/[b]/c` against `/a/x/c` and returns the bracketed segments, or null. */
function match(pattern: string, path: string): Params | null {
  const want = pattern.split("/");
  const got = path.split("/");
  if (want.length !== got.length) return null;
  const params: Params = {};
  for (let i = 0; i < want.length; i++) {
    const seg = want[i]!;
    const value = got[i]!;
    if (seg.startsWith("[") && seg.endsWith("]")) {
      if (!value) return null;
      params[seg.slice(1, -1)] = decodeURIComponent(value);
    } else if (seg !== value) return null;
  }
  return params;
}

function industryTitle(slug: string): string | undefined {
  return Object.hasOwn(INDUSTRY_NAMES, slug) ? INDUSTRY_NAMES[slug] : undefined;
}

function industryHref(slug: string, chapter?: string): string {
  return chapter ? `${ROUTES.industries}/${slug}/${chapter}` : `${ROUTES.industries}/${slug}`;
}

function exerciseOf(slug: string): NextAction {
  return {
    href: industryHref(slug, "ejercicio"),
    label: "Probar el ejercicio de esta industria",
    text: `Un ejercicio interactivo de ${industryTitle(slug)}, sin IA.`,
  };
}

function industryHub({ slug }: Params): NextAction[] {
  if (!industryTitle(slug!)) return [];
  const first = CHAPTERS[0];
  return [
    {
      href: industryHref(slug!, first.slug),
      label: `Empezar por «${first.title}»`,
      text: "El primer capítulo de la guía.",
    },
    FIT,
  ];
}

/** A chapter: the next chapter, then the industry's exercise, then offers (deduplicated by href). */
function industryChapter({ slug, seccion }: Params): NextAction[] {
  if (!industryTitle(slug!)) return [];
  const at = CHAPTERS.findIndex((c) => c.slug === seccion);
  if (at < 0) return [];
  // Neon §4: after the exercise, rehearse it (question bank, then AI or peer practice).
  if (seccion === "ejercicio") return [QUESTION_BANK, PRACTICE_AI];
  const next = CHAPTERS[at + 1];
  const candidates: NextAction[] = [];
  if (next) {
    candidates.push({
      href: industryHref(slug!, next.slug),
      label: `Siguiente capítulo: ${next.title}`,
      text: `Sigue con la guía de ${industryTitle(slug!)}.`,
    });
  }
  candidates.push(exerciseOf(slug!), OFFERS);
  return unique(candidates);
}

function unique(actions: NextAction[]): NextAction[] {
  const seen = new Set<string>();
  return actions.filter((a) => (seen.has(a.href) ? false : (seen.add(a.href), true)));
}

/**
 * Pathname → actions. Every content page, tool and pillar landing in the tree
 * (docs/design/product-map-neon.md §2, table in §4). Pages without an entry show no band: the
 * home, `/empezar` (it is the triage), account, sign-in, legal.
 */
const MAP: Entry[] = [
  { pattern: ROUTES.diagnostic, actions: [INDUSTRIES_MAP, FIT] },

  { pattern: ROUTES.industries, actions: [DIAGNOSTIC, FIT] },
  { pattern: `${ROUTES.industries}/[slug]`, actions: industryHub },
  { pattern: `${ROUTES.industries}/[slug]/[seccion]`, actions: industryChapter },

  { pattern: ROUTES.prep, actions: [CV_BLOCK, EXERCISES] },
  { pattern: ROUTES.cvBlock, actions: [CV_REVIEW, FIT] },
  { pattern: ROUTES.cvReview, actions: [FIT, OFFERS] },
  { pattern: `${ROUTES.prep}/guias/[guia]`, actions: [EXERCISES, PRACTICE_AI] },
  { pattern: ROUTES.exercises, actions: [QUESTION_BANK, PRACTICE_AI] },
  { pattern: ROUTES.study, actions: [EXERCISES, QUESTION_BANK] },
  { pattern: ROUTES.questionBank, actions: [PRACTICE_AI, PEER_PRACTICE] },
  { pattern: ROUTES.practiceAi, actions: [QUESTION_BANK, OFFERS] },
  { pattern: ROUTES.resources, actions: [PREP, OFFERS] },

  { pattern: ROUTES.offers, actions: [ALERTS, TRACKER] },
  { pattern: ROUTES.fit, actions: [TRACKER, ALERTS] },
  { pattern: ROUTES.events, actions: [CALENDAR, ASSOCIATIONS] },
  { pattern: ROUTES.calendar, actions: [ALERTS, TRACKER] },
  // A profile has its own next steps ("Prepárate para entrar"), so only the directory shows the band.
  { pattern: ROUTES.companies, actions: [CALENDAR, TRACKER] },
  { pattern: ROUTES.tracker, actions: [CALENDAR, PREP] },
  { pattern: ROUTES.alerts, actions: [OFFERS, FIT] },

  {
    pattern: ROUTES.community,
    actions: [
      {
        href: ROUTES.communityQuestions,
        label: "Leer las preguntas y respuestas",
        text: "Dudas de estudiantes por industria.",
      },
      ASSOCIATIONS,
    ],
  },
  { pattern: ROUTES.communityQuestions, actions: [QUESTION_BANK, ASSOCIATIONS] },
  { pattern: ROUTES.peerPractice, actions: [QUESTION_BANK, PRACTICE_AI] },
  {
    pattern: ROUTES.associations,
    actions: [
      {
        href: ROUTES.universities,
        label: "Buscar tu universidad",
        text: "Clubes, comunidades y eventos en tu entorno.",
      },
      EVENTS,
    ],
  },
  { pattern: ROUTES.universities, actions: [ASSOCIATIONS, EVENTS] },
  { pattern: `${ROUTES.universities}/[slug]`, actions: [ASSOCIATIONS, EVENTS] },
  {
    pattern: ROUTES.contribute,
    actions: [
      {
        href: ROUTES.community,
        label: "Volver a Comunidad",
        text: "Preguntas, práctica y asociaciones.",
      },
    ],
  },
];

/** The actions for a pathname, at most two. An empty list means: show no band. */
export function resolveNextSteps(pathname: string): NextAction[] {
  const path = clean(pathname);
  for (const entry of MAP) {
    const params = match(entry.pattern, path);
    if (!params) continue;
    const actions = typeof entry.actions === "function" ? entry.actions(params) : entry.actions;
    return actions.slice(0, MAX_ACTIONS);
  }
  return [];
}

/** Every static pattern with an entry, for tests and docs. */
export const NEXT_STEP_PATTERNS: readonly string[] = MAP.map((e) => e.pattern);
