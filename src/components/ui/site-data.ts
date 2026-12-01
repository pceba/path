/**
 * Site routes and shell navigation. Industries, sections, preparation guides and resources are
 * data in `content/catalog.ts`; this file only holds the fixed frame around them.
 */

export const ROUTES = {
  home: "/",
  industries: "/industrias",
  consulting: "/industrias/consultoria",
  prep: "/preparacion",
  resources: "/recursos",
  offers: "/ofertas",
  /** Tools. `/candidaturas` is built by the P1 stream; `/encaje` works without an account. */
  tracker: "/candidaturas",
  /** Quiz "¿Qué industria encaja contigo?", built by another stream. */
  diagnostic: "/diagnostico",
  fit: "/encaje",
  /** Section-by-section CV feedback with the visitor's own API key (BYOK). */
  cv: "/preparacion/cv/revisar",
  /** Interview practice with the visitor's own API key (BYOK). */
  practice: "/preparacion/practica-ia",
  calendar: "/calendario",
  start: "/empezar",
  /** "Mi semana": up to five ranked things to do, computed in the browser. */
  week: "/semana",
  contribute: "/contribuir",
  /** Owned by WS-C: magic-link sign-in, which also creates the account on first use. */
  signIn: "/entrar",
  /** The same page in create-account mode (`modo=crear`). */
  signUp: "/entrar?modo=crear",
  account: "/cuenta",
  /**
   * Phase 1 skeleton (docs/design/nav-ux-decisions.md). Some pages land in later sessions of the
   * same batch; `cv` and `practice` move to `cvReview` and `practiceAi` with 308 redirects.
   */
  cvBlock: "/preparacion/cv",
  cvReview: "/preparacion/cv/revisar",
  practiceAi: "/preparacion/practica-ia",
  exercises: "/preparacion/ejercicios",
  questionBank: "/preparacion/preguntas",
  events: "/eventos",
  alerts: "/alertas",
  accountAlerts: "/cuenta/alertas",
  accountPractice: "/cuenta/practica",
  community: "/comunidad",
  communityQuestions: "/comunidad/preguntas",
  peerPractice: "/comunidad/practica-en-pareja",
  associations: "/comunidad/asociaciones",
  universities: "/comunidad/universidades",
  privacy: "/legal/privacidad",
  terms: "/legal/terminos",
  cookies: "/legal/cookies",
  legalNotice: "/legal/aviso-legal",
} as const;

/** Public source code. Content is CC BY-SA 4.0, code MIT. */
export const REPO_URL = "https://github.com/pceba/path";

/** Main navigation: four items. `match` marks the link as current for every path under it. */
export const NAV_LINKS = [
  { href: ROUTES.industries, label: "Industrias", match: "/industrias" },
  { href: ROUTES.prep, label: "Preparación", match: "/preparacion" },
  { href: ROUTES.resources, label: "Recursos", match: "/recursos" },
  { href: ROUTES.offers, label: "Ofertas", match: "/ofertas" },
] as const;

/** Tools shown in the "Herramientas" menu, the command palette and the footer. */
export const TOOLS = [
  {
    href: ROUTES.fit,
    label: "Encaje",
    text: "Ordena las seis industrias según tu perfil. Tu CV no sale del navegador.",
  },
  {
    href: ROUTES.cv,
    label: "Revisar CV",
    text: "Comentarios sección a sección con tu propia clave. Ves antes qué texto sale.",
  },
  {
    href: ROUTES.diagnostic,
    label: "Diagnóstico",
    text: "¿Qué industria encaja contigo? Unas preguntas y una primera idea.",
  },
  {
    href: ROUTES.tracker,
    label: "Candidaturas",
    text: "Un tablero para seguir cada solicitud, de guardada a oferta.",
  },
  {
    href: ROUTES.week,
    label: "Mi semana",
    text: "Hasta cinco cosas para esta semana, la más útil primero.",
  },
  {
    href: ROUTES.practice,
    label: "Práctica con IA",
    text: "Ensaya un caso o una entrevista con tu propia clave. No sale de tu navegador.",
  },
  {
    href: ROUTES.offers,
    label: "Ofertas",
    text: "Prácticas y puestos junior, con enlace al anuncio original.",
  },
  {
    href: ROUTES.calendar,
    label: "Calendario",
    text: "Cuándo abre cada programa, con enlace a la web oficial de la empresa.",
  },
] as const;

export const FOOTER_GROUPS = [
  {
    title: "Herramientas",
    links: [
      { href: ROUTES.start, label: "Empieza aquí" },
      { href: ROUTES.diagnostic, label: "Diagnóstico" },
      { href: ROUTES.fit, label: "Encaje" },
      { href: ROUTES.cv, label: "Revisar CV" },
      { href: ROUTES.tracker, label: "Candidaturas" },
      { href: ROUTES.week, label: "Mi semana" },
      { href: ROUTES.practice, label: "Práctica con IA" },
      { href: ROUTES.offers, label: "Ofertas" },
      { href: ROUTES.calendar, label: "Calendario" },
    ],
  },
  {
    title: "Preparación",
    links: [
      { href: ROUTES.prep, label: "Guías de preparación" },
      { href: ROUTES.resources, label: "Biblioteca de recursos" },
      { href: ROUTES.contribute, label: "Contribuir como experto" },
    ],
  },
  {
    title: "Cuenta",
    links: [
      { href: ROUTES.signIn, label: "Entrar o crear cuenta" },
      { href: ROUTES.account, label: "Mi cuenta" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: ROUTES.privacy, label: "Privacidad" },
      { href: ROUTES.terms, label: "Términos de uso" },
      { href: ROUTES.cookies, label: "Cookies" },
      { href: ROUTES.legalNotice, label: "Aviso legal" },
    ],
  },
] as const;
