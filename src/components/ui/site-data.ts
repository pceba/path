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
  study: "/estudio",
  events: "/eventos",
  alerts: "/alertas",
  semanal: "/semanal",
  accountAlerts: "/cuenta/alertas",
  accountPractice: "/cuenta/practica",
  community: "/comunidad",
  communityQuestions: "/comunidad/preguntas",
  peerPractice: "/comunidad/practica-en-pareja",
  associations: "/comunidad/asociaciones",
  retoPath: "/comunidad/reto-path",
  universities: "/comunidad/universidades",
  /** Company profiles for students. */
  companies: "/empresas",
  /** Sponsorship page for employers (it lived at /empresas until December 2026). */
  forCompanies: "/para-empresas",
  editorialBoard: "/consejo-editorial",
  privacy: "/legal/privacidad",
  terms: "/legal/terminos",
  cookies: "/legal/cookies",
  legalNotice: "/legal/aviso-legal",
  accessibility: "/legal/accesibilidad",
  sponsorship: "/legal/patrocinio",
} as const;

/**
 * Navigation: one source for the header menus, the footer, the command palette and the phone
 * bottom bar (docs/design/nav-ux-decisions.md, Neon product map §4). The industries inside
 * the Industrias menu come from `content/catalog.ts` (`nav/nav-menus.ts` adds them), so a new
 * industry never needs an edit here. Names follow the naming table (§6): one name per concept.
 */

/** A link in a menu: the name, where it goes and one line saying what it is for. */
export type NavItem = { href: string; label: string; text: string };

export type NavPillar = {
  id: "industrias" | "preparacion" | "oportunidades" | "comunidad";
  label: string;
  /** Path prefixes that mark the pillar as the current section. */
  match: readonly string[];
  /** The pillar's own landing page, shown above the list. */
  lead?: NavItem;
  /** The list. In Industrias the industries are added in front of it. */
  items: readonly NavItem[];
  /** Below a rule, after the list. */
  foot?: readonly NavItem[];
  /** True when the catalog's industries are the list (see `nav/nav-menus.ts`). */
  industries?: boolean;
};

/** The four pillars of the main menu, in order. */
export const NAV_PILLARS: readonly NavPillar[] = [
  {
    id: "industrias",
    label: "Industrias",
    match: ["/industrias", "/diagnostico"],
    industries: true,
    lead: {
      href: ROUTES.industries,
      label: "Mapa de las industrias",
      text: "Cómo se comparan, de un vistazo.",
    },
    items: [],
    foot: [
      {
        href: ROUTES.diagnostic,
        label: "Diagnóstico",
        text: "Qué industria encaja contigo, en ocho preguntas.",
      },
    ],
  },
  {
    id: "preparacion",
    label: "Preparación",
    match: ["/preparacion", "/recursos", "/estudio"],
    lead: {
      href: ROUTES.prep,
      label: "Portada de Preparación",
      text: "Por dónde empezar a preparar un proceso.",
    },
    items: [
      {
        href: ROUTES.study,
        label: "Mi estudio",
        text: "Plan, progreso, apuntes y repaso.",
      },
      {
        href: ROUTES.cvBlock,
        label: "CV y carta",
        text: "Guía, plantillas y revisión con IA.",
      },
      {
        href: ROUTES.prep,
        label: "Guías de selección",
        text: "Las seis pruebas habituales.",
      },
      {
        href: ROUTES.exercises,
        label: "Ejercicios sin IA",
        text: "Practica sin cuenta ni clave.",
      },
      {
        href: ROUTES.questionBank,
        label: "Banco de preguntas",
        text: "Preguntas tipo con rúbrica.",
      },
      {
        href: ROUTES.practiceAi,
        label: "Práctica con IA",
        text: "Entrevistas simuladas con tu clave.",
      },
      {
        href: ROUTES.resources,
        label: "Recursos",
        text: "Libros, webs y cursos revisados.",
      },
    ],
  },
  {
    id: "oportunidades",
    label: "Oportunidades",
    match: [
      "/ofertas",
      "/empresas",
      "/encaje",
      "/eventos",
      "/calendario",
      "/candidaturas",
      "/alertas",
      "/cuenta/alertas",
    ],
    items: [
      {
        href: ROUTES.offers,
        label: "Ofertas",
        text: "Prácticas y puestos junior.",
      },
      {
        href: ROUTES.companies,
        label: "Empresas",
        text: "Quién es cada una y cómo se entra.",
      },
      {
        href: ROUTES.fit,
        label: "Encaje",
        text: "Tu CV frente a las ofertas.",
      },
      {
        href: ROUTES.events,
        label: "Eventos",
        text: "Ferias, open days y hackathons.",
      },
      {
        href: ROUTES.calendar,
        label: "Calendario",
        text: "Cuándo abre cada programa.",
      },
      {
        href: ROUTES.tracker,
        label: "Candidaturas",
        text: "Tus solicitudes, fase a fase.",
      },
      {
        href: ROUTES.alerts,
        label: "Alertas",
        text: "Avisos por email de ofertas nuevas.",
      },
    ],
  },
  {
    id: "comunidad",
    label: "Comunidad",
    match: ["/comunidad", "/contribuir"],
    lead: {
      href: ROUTES.community,
      label: "Portada de Comunidad",
      text: "Qué hay en Comunidad y cómo se usa.",
    },
    items: [
      {
        href: ROUTES.communityQuestions,
        label: "Preguntas y respuestas",
        text: "Dudas de estudiantes por industria.",
      },
      {
        href: ROUTES.peerPractice,
        label: "Práctica en pareja",
        text: "Simula entrevistas con alguien (18+).",
      },
      {
        href: ROUTES.associations,
        label: "Asociaciones y comunidades",
        text: "Clubes universitarios y abiertos.",
      },
      {
        href: ROUTES.universities,
        label: "Universidades",
        text: "Qué hay en la tuya.",
      },
      {
        href: ROUTES.contribute,
        label: "Contribuir",
        text: "Revisa guías o propón fuentes.",
      },
    ],
  },
];

/** Every link of a pillar in reading order: landing, list, foot. */
export const pillarItems = (p: NavPillar): NavItem[] => [
  ...(p.lead ? [p.lead] : []),
  ...p.items,
  ...(p.foot ?? []),
];

/**
 * Footer: four columns (Neon §4). An item with `auth` is shown only for that session state
 * (Entrar without a session, Mi cuenta with one); `external` opens in a new tab.
 */
export type FooterLink = {
  href: string;
  label: string;
  auth?: "in" | "out";
  external?: boolean;
};

export const FOOTER_GROUPS: readonly { title: string; links: readonly FooterLink[] }[] = [
  {
    title: "Explorar",
    links: [
      { href: ROUTES.start, label: "Empezar" },
      { href: ROUTES.industries, label: "Industrias" },
      { href: ROUTES.companies, label: "Empresas" },
      { href: ROUTES.diagnostic, label: "Diagnóstico" },
      { href: ROUTES.fit, label: "Encaje" },
      { href: ROUTES.semanal, label: "Path Semanal" },
    ],
  },
  {
    title: "Preparar y aplicar",
    links: [
      { href: ROUTES.prep, label: "Preparación" },
      { href: ROUTES.study, label: "Mi estudio" },
      { href: ROUTES.cvBlock, label: "CV y carta" },
      { href: ROUTES.offers, label: "Ofertas" },
      { href: ROUTES.events, label: "Eventos" },
      { href: ROUTES.calendar, label: "Calendario" },
      { href: ROUTES.tracker, label: "Candidaturas" },
      { href: ROUTES.alerts, label: "Alertas" },
    ],
  },
  {
    title: "Comunidad",
    links: [
      { href: ROUTES.communityQuestions, label: "Preguntas y respuestas" },
      { href: ROUTES.peerPractice, label: "Práctica en pareja (18+)" },
      { href: ROUTES.associations, label: "Asociaciones" },
      { href: ROUTES.universities, label: "Universidades" },
      { href: ROUTES.contribute, label: "Contribuir" },
    ],
  },
  {
    title: "Path y legal",
    links: [
      { href: ROUTES.signIn, label: "Entrar", auth: "out" },
      { href: ROUTES.account, label: "Mi cuenta", auth: "in" },
      { href: ROUTES.editorialBoard, label: "Consejo editorial" },
      { href: ROUTES.forCompanies, label: "Para empresas" },
      { href: ROUTES.privacy, label: "Privacidad" },
      { href: ROUTES.terms, label: "Términos de uso" },
      { href: ROUTES.cookies, label: "Cookies" },
      { href: ROUTES.legalNotice, label: "Aviso legal" },
      { href: ROUTES.accessibility, label: "Accesibilidad" },
      { href: ROUTES.sponsorship, label: "Patrocinio" },
    ],
  },
];
