/**
 * The site's catalogue: industries, their sections and segments, cross-industry preparation
 * guides and the resource library. Navigation, breadcrumbs, previous/next, "related" links, the
 * map and the home all read from here, so content sessions add pages by editing data and
 * dropping MDX files, never navigation code.
 *
 * Conventions (see content/README.md):
 * - An industry page `/industrias/<slug>/<page>` renders `content/industrias/<slug>/<page>.mdx`.
 *   Every chapter of every industry must have that file (an outline when nothing is citable yet).
 * - Sources for an industry live in `content/industrias/<slug>/meta.ts` (`meta`, `sources`);
 *   `<Cite n={k} />` in any of its MDX points at `sources[k - 1]`.
 * - A preparation guide with `hasContent: true` renders `content/preparacion/<slug>.mdx`.
 *
 * Plain data and pure helpers only: safe to import from server and client components.
 */

export type IndustrySlug =
  | "consultoria"
  | "inteligencia-artificial"
  | "data-science"
  | "private-equity"
  | "banca-de-inversion"
  | "big-law"
  | "emprendimiento";

/**
 * Matches the Rust `Industry` enum (crates/cw-domain) used by postings and matching. It is the
 * engine's list, not the site's: an industry the engine has no rules for yet has no `rust` value.
 */
export type RustIndustry =
  | "consulting"
  | "ai"
  | "data-science"
  | "private-equity"
  | "investment-banking"
  | "big-law"
  | "entrepreneurship";

/**
 * `live`: the chapters carry cited content. `preparing`: the ten chapters exist as MDX outlines
 * (what each will cover, no facts). The hub and every chapter render in both cases; the status
 * is never shown to readers as a badge.
 */
export type Status = "live" | "preparing";

export type Page = {
  slug: string;
  title: string;
  /** One line shown in lists, section nav and previous/next. */
  summary: string;
  /** Preparation guides this page feeds into (drives the "related" links). */
  prep?: PrepSlug[];
};

export type Industry = {
  slug: IndustrySlug;
  title: string;
  /**
   * The engine's name for this industry, or absent when the engine has no rules for it yet (every
   * industry has them today; a new one starts without). Read it through `engineIndustry`; never
   * assume it exists.
   */
  rust?: RustIndustry;
  /** Short label for tight spaces (a column head, a chip). Falls back to `title` when absent. */
  short?: string;
  /** One certain sentence: what the industry is. Shown on the map, the home and the hub. */
  line: string;
  status: Status;
  /** The ten chapters in `SECTION_SLUGS` order. Previous/next follows this list. */
  sections: Page[];
  /** Pages outside the ten chapters. Empty today: `estrategia` became the `subsectores` chapter. */
  segments: Page[];
  /** Section slug to suggest as the first read on the hub. */
  startHere?: string;
};

/**
 * The ten chapters of every industry hub, in reading order. The same slugs, titles and order in
 * all industries (docs/design/product-map-neon.md §3). A chapter with nothing citable yet is
 * an MDX outline: what it will cover, no facts.
 */
export const SECTION_SLUGS = [
  "como-funciona",
  "subsectores",
  "el-trabajo",
  "perfiles",
  "empresas",
  "sueldos",
  "proceso",
  "ejercicio",
  "recursos",
  "personas",
] as const;

export type SectionSlug = (typeof SECTION_SLUGS)[number];

/** One title per chapter, shared by all industries. */
export const SECTION_TITLES: Record<SectionSlug, string> = {
  "como-funciona": "Cómo funciona",
  subsectores: "Subsectores y roles",
  "el-trabajo": "El trabajo",
  perfiles: "Perfiles y grados",
  empresas: "Empresas en España",
  sueldos: "Sueldos",
  proceso: "Proceso de selección",
  ejercicio: "Ejercicio",
  recursos: "Recursos",
  personas: "Personas",
};

/**
 * How the hub groups the chapters: the numbered guide, then the industry's own exercise (band 4),
 * then the annexes. Derived from `SECTION_SLUGS`, so the order stays in one place.
 */
export const CHAPTER_GROUPS = {
  guide: SECTION_SLUGS.slice(0, 7),
  exercise: "ejercicio",
  annex: ["recursos", "personas"],
} as const;

/** Slugs that used to exist and now live elsewhere. The route redirects them (308). */
const LEGACY_SECTIONS: Partial<Record<IndustrySlug, Record<string, SectionSlug>>> = {
  consultoria: { estrategia: "subsectores", "caso-practico": "ejercicio" },
};

/** The current chapter that replaced an old slug, or undefined when `slug` was never moved. */
export function legacySection(industry: string, slug: string): SectionSlug | undefined {
  return LEGACY_SECTIONS[industry as IndustrySlug]?.[slug];
}

/** Every old slug with its industry, for `generateStaticParams` (so the redirects prerender). */
export function legacySectionParams(): { slug: string; seccion: string }[] {
  return Object.entries(LEGACY_SECTIONS).flatMap(([slug, map]) =>
    Object.keys(map ?? {}).map((seccion) => ({ slug, seccion })),
  );
}

type Chapter = { summary: string; prep?: PrepSlug[] };

/** Builds the ten chapters of an industry, always in `SECTION_SLUGS` order. */
function chapters(info: Record<SectionSlug, Chapter>): Page[] {
  return SECTION_SLUGS.map((slug) => ({
    slug,
    title: SECTION_TITLES[slug],
    summary: info[slug].summary,
    ...(info[slug].prep ? { prep: info[slug].prep } : {}),
  }));
}

export const INDUSTRIES: readonly Industry[] = [
  {
    slug: "consultoria",
    title: "Consultoría",
    rust: "consulting",
    line: "Asesorar a empresas por proyectos: estrategia, gestión y tecnología.",
    status: "live",
    startHere: "como-funciona",
    sections: chapters({
      "como-funciona": {
        summary: "Tipos de firma, cómo se organiza el trabajo y cómo se sube de nivel.",
      },
      subsectores: {
        summary:
          "Estrategia, operaciones, tecnología y transformación. Por ahora, la consultoría de estrategia: McKinsey, BCG y Bain y los programas que abren.",
        prep: ["entrevistas-de-caso"],
      },
      "el-trabajo": {
        summary: "Una semana de ejemplo, las habilidades que se usan, viajes y horas.",
      },
      perfiles: {
        summary: "Los grados y perfiles de entrada y lo que piden las firmas.",
      },
      empresas: {
        summary: "Quién contrata, en qué oficinas y con qué programas de entrada.",
      },
      sueldos: {
        summary: "Solo estudios citados, con su año y sus límites.",
      },
      proceso: {
        summary: "Fases, fechas publicadas y cómo prepararte.",
        prep: ["entrevistas-de-caso", "cv-y-carta"],
      },
      ejercicio: {
        summary:
          "Caso práctico guiado: una estimación de mercado paso a paso, con pistas. Sin IA y sin cuenta.",
        prep: ["entrevistas-de-caso"],
      },
      recursos: {
        summary: "Webs oficiales de las firmas, guías y material para practicar.",
      },
      personas: {
        summary: "Networking bien hecho y una plantilla de mensaje.",
        prep: ["networking"],
      },
    }),
    segments: [],
  },
  {
    slug: "inteligencia-artificial",
    title: "Inteligencia artificial",
    short: "IA",
    rust: "ai",
    line: "Construir, integrar y evaluar sistemas de inteligencia artificial, y los puestos que giran en torno a ellos.",
    status: "live",
    startHere: "como-funciona",
    sections: chapters({
      "como-funciona": {
        summary: "Cómo se organiza el trabajo con IA en las empresas y qué hace cada equipo.",
      },
      subsectores: {
        summary: "Applied AI, ML engineering, investigación y MLOps, con los roles de cada uno.",
      },
      "el-trabajo": {
        summary:
          "Un día de trabajo, las herramientas que se usan y cómo se mide un buen resultado.",
      },
      perfiles: {
        summary: "Los grados y los conocimientos técnicos que piden los puestos.",
      },
      empresas: {
        summary: "Tipos de empresa que contratan en España y qué buscan en un perfil junior.",
      },
      sueldos: {
        summary: "Solo estudios citados, con su año y sus límites.",
      },
      proceso: {
        summary: "Rondas habituales, pruebas técnicas y cómo prepararte.",
        prep: ["entrevistas-tecnicas"],
      },
      ejercicio: {
        summary:
          "Diseño guiado de un sistema ML o LLM: datos, evaluación, latencia y fallos. Sin IA y sin cuenta.",
        prep: ["entrevistas-tecnicas"],
      },
      recursos: {
        summary: "Cursos, documentación y material oficial para practicar.",
      },
      personas: {
        summary: "Cómo hablar con quien ya trabaja en IA y dónde encontrar comunidades.",
        prep: ["networking"],
      },
    }),
    segments: [],
  },
  {
    slug: "data-science",
    title: "Data science",
    rust: "data-science",
    line: "Analizar datos y construir modelos que ayudan a tomar decisiones.",
    status: "live",
    startHere: "como-funciona",
    sections: chapters({
      "como-funciona": {
        summary: "Cómo trabajan los equipos de datos y dónde encajan dentro de una empresa.",
      },
      subsectores: {
        summary: "Analytics, product data science y ML aplicado, con los roles de cada uno.",
      },
      "el-trabajo": {
        summary: "Un día de trabajo, las herramientas que se usan y cómo se comunica un resultado.",
      },
      perfiles: {
        summary: "Los grados y los conocimientos técnicos que piden los puestos.",
      },
      empresas: {
        summary: "Tipos de empresa que contratan en España y qué buscan en un perfil junior.",
      },
      sueldos: {
        summary: "Solo estudios citados, con su año y sus límites.",
      },
      proceso: {
        summary: "Rondas habituales, pruebas técnicas y cómo prepararte.",
        prep: ["entrevistas-tecnicas"],
      },
      ejercicio: {
        summary:
          "Ejercicio guiado de SQL e interpretación de un experimento A/B. Sin IA y sin cuenta.",
        prep: ["entrevistas-tecnicas"],
      },
      recursos: {
        summary: "Cursos, documentación y conjuntos de datos abiertos para practicar.",
      },
      personas: {
        summary: "Cómo hablar con quien ya trabaja con datos y dónde encontrar comunidades.",
        prep: ["networking"],
      },
    }),
    segments: [],
  },
  {
    slug: "private-equity",
    title: "Private equity",
    rust: "private-equity",
    line: "Fondos que compran participaciones en empresas, las gestionan durante años y las venden.",
    status: "live",
    startHere: "como-funciona",
    sections: chapters({
      "como-funciona": {
        summary: "Cómo funciona un fondo: de levantar capital a vender las participadas.",
      },
      subsectores: {
        summary: "Buyout, growth, venture capital e infraestructuras, con los roles de cada uno.",
      },
      "el-trabajo": {
        summary: "Una semana de ejemplo, la escalera de niveles y el tipo de tareas de cada uno.",
      },
      perfiles: {
        summary: "La formación y la experiencia que piden los fondos y cómo se entra.",
      },
      empresas: {
        summary: "Tipos de fondo con presencia en España y qué buscan en un perfil junior.",
      },
      sueldos: {
        summary: "Solo estudios citados, con su año y sus límites.",
      },
      proceso: {
        summary: "Rondas habituales, pruebas de modelización y cómo prepararte.",
        prep: ["entrevistas-de-caso", "pruebas-de-modelizacion"],
      },
      ejercicio: {
        summary:
          "Mini-caso guiado de inversión: las palancas de retorno de un LBO sencillo. Sin IA y sin cuenta.",
        prep: ["pruebas-de-modelizacion"],
      },
      recursos: {
        summary: "Asociaciones del sector, informes y material para practicar.",
      },
      personas: {
        summary: "Cómo hablar con quien ya trabaja en un fondo y dónde encontrar comunidades.",
        prep: ["networking"],
      },
    }),
    segments: [],
  },
  {
    slug: "banca-de-inversion",
    title: "Banca de inversión",
    rust: "investment-banking",
    line: "Asesorar a empresas en compras, ventas, fusiones y salidas a bolsa.",
    status: "live",
    startHere: "como-funciona",
    sections: chapters({
      "como-funciona": {
        summary:
          "Qué hace un banco de inversión, quién contrata en España y por qué puertas se entra.",
      },
      subsectores: {
        summary: "M&A, ECM y DCM, mercados y reestructuración, con los roles de cada uno.",
      },
      "el-trabajo": {
        summary: "La semana de un analista, la escalera de niveles y las horas.",
      },
      perfiles: {
        summary: "Los grados y los conocimientos que piden los bancos.",
      },
      empresas: {
        summary: "Bancos españoles, boutiques, Big Four y bancos internacionales: quién contrata.",
      },
      sueldos: {
        summary: "Rangos por nivel de un estudio de remuneración, con su año y sus límites.",
      },
      proceso: {
        summary: "Calendario en España, lo que sabemos de las fases y los temas técnicos.",
        prep: [
          "entrevistas-tecnicas",
          "pruebas-de-modelizacion",
          "assessment-centres",
          "cv-y-carta",
        ],
      },
      ejercicio: {
        summary:
          "Lectura guiada de una cuenta de resultados y valoración básica por múltiplos y DCF. Sin IA y sin cuenta.",
        prep: ["pruebas-de-modelizacion"],
      },
      recursos: {
        summary: "Webs oficiales, prensa y material para prepararte.",
      },
      personas: {
        summary: "Cómo hablar con quien ya trabaja ahí, sin universidad «target».",
        prep: ["networking"],
      },
    }),
    segments: [],
  },
  {
    slug: "big-law",
    title: "Big Law",
    rust: "big-law",
    line: "Los grandes despachos de abogados de negocios: operaciones, litigios y regulación.",
    status: "live",
    startHere: "como-funciona",
    sections: chapters({
      "como-funciona": {
        summary: "Qué hace un despacho de negocios, cómo gana dinero y cómo se entra en España.",
      },
      subsectores: {
        summary:
          "Mercantil y M&A, bancario, fiscal, procesal y laboral, con los roles de cada área.",
      },
      "el-trabajo": {
        summary: "La semana de un júnior y la escalera de niveles.",
      },
      perfiles: {
        summary: "Los grados y los requisitos de acceso que piden los despachos.",
      },
      empresas: {
        summary: "Despachos españoles e internacionales en Madrid y Barcelona, y qué ofrecen.",
      },
      sueldos: {
        summary: "Medias por nivel de un estudio salarial del sector legal, con sus límites.",
      },
      proceso: {
        summary: "Del grado al examen de acceso y cómo reclutan los despachos.",
        prep: ["assessment-centres", "cv-y-carta"],
      },
      ejercicio: {
        summary: "Análisis guiado de una cláusula o de un supuesto mercantil. Sin IA y sin cuenta.",
      },
      recursos: {
        summary: "La ley, la convocatoria del examen y las páginas de talento de los despachos.",
      },
      personas: {
        summary: "Cómo hablar con quien ya trabaja ahí, sin universidad «target».",
        prep: ["networking"],
      },
    }),
    segments: [],
  },
  {
    slug: "emprendimiento",
    title: "Emprendimiento",
    rust: "entrepreneurship",
    line: "Montar una empresa propia o crecer dentro de una startup, desde la primera idea hasta el primer cliente.",
    status: "live",
    startHere: "como-funciona",
    sections: chapters({
      "como-funciona": {
        summary: "Cómo nace y crece una startup, y qué caminos hay para entrar en el ecosistema.",
      },
      subsectores: {
        summary:
          "Startups propias, venture building, aceleradoras e incubadoras, primeros empleados en startups y emprendimiento social.",
      },
      "el-trabajo": {
        summary: "Un día de trabajo en una startup, las habilidades que se usan y el ritmo.",
      },
      perfiles: {
        summary: "Los grados y la experiencia que ayudan, y cómo compensar lo que falta.",
      },
      empresas: {
        summary: "Tipos de organización del ecosistema en España y qué buscan en un perfil junior.",
      },
      sueldos: {
        summary: "Solo estudios citados, con su año y sus límites.",
      },
      proceso: {
        summary: "Cómo se entra en una startup o en un programa de aceleración y cómo prepararte.",
        prep: ["fit-y-comportamiento"],
      },
      ejercicio: {
        summary:
          "Caso guiado en 4 pasos: Unit Economics (LTV/CAC y Payback), Runway, Burn Multiple y Cap Table. Sin IA y sin cuenta.",
      },
      recursos: {
        summary: "Programas, guías y material oficial para empezar.",
      },
      personas: {
        summary: "Cómo hablar con quien ya emprende y dónde encontrar comunidades.",
        prep: ["networking"],
      },
    }),
    segments: [],
  },
];

/* ---------------------------------------------------------------- preparation guides */

export type PrepSlug =
  | "entrevistas-de-caso"
  | "entrevistas-tecnicas"
  | "pruebas-de-modelizacion"
  | "assessment-centres"
  | "cv-y-carta"
  | "fit-y-comportamiento"
  | "networking";

export type PrepGuide = {
  slug: PrepSlug;
  title: string;
  summary: string;
  /** Industries where this kind of preparation matters; drives cross-industry links. */
  industries: IndustrySlug[];
  /** When true, `content/preparacion/<slug>.mdx` exists and is rendered. */
  hasContent: boolean;
};

export const PREP_GUIDES: readonly PrepGuide[] = [
  {
    slug: "entrevistas-de-caso",
    title: "Entrevistas de caso",
    summary:
      "Cómo estructurar un problema de negocio en voz alta, analizar datos sin calculadora y cerrar con una recomendación.",
    industries: ["consultoria", "private-equity"],
    hasContent: true,
  },
  {
    slug: "entrevistas-tecnicas",
    title: "Entrevistas técnicas",
    summary: "Preguntas de conocimiento y ejercicios prácticos sobre la materia del puesto.",
    industries: ["inteligencia-artificial", "data-science", "banca-de-inversion"],
    hasContent: true,
  },
  {
    slug: "pruebas-de-modelizacion",
    title: "Pruebas de modelización",
    summary: "Construir o revisar un modelo financiero con tiempo limitado.",
    industries: ["banca-de-inversion", "private-equity"],
    hasContent: true,
  },
  {
    slug: "assessment-centres",
    title: "Assessment centres",
    summary: "Jornadas con dinámicas de grupo, presentaciones y entrevistas seguidas.",
    industries: ["consultoria", "banca-de-inversion", "big-law"],
    hasContent: true,
  },
  {
    slug: "cv-y-carta",
    title: "CV y carta de presentación",
    summary: "El primer filtro de casi todos los procesos: qué contar y cómo.",
    industries: [
      "consultoria",
      "inteligencia-artificial",
      "data-science",
      "private-equity",
      "banca-de-inversion",
      "big-law",
      "emprendimiento",
    ],
    hasContent: false,
  },
  {
    slug: "fit-y-comportamiento",
    title: "Fit y comportamiento",
    summary:
      "Contar tu trayectoria y responder a preguntas de comportamiento con ejemplos propios.",
    industries: [
      "consultoria",
      "inteligencia-artificial",
      "data-science",
      "private-equity",
      "banca-de-inversion",
      "big-law",
      "emprendimiento",
    ],
    hasContent: true,
  },
  {
    slug: "networking",
    title: "Networking",
    summary: "Hablar con quien ya trabaja ahí, sin pedir trabajo y sin incomodar.",
    industries: [
      "consultoria",
      "inteligencia-artificial",
      "data-science",
      "private-equity",
      "banca-de-inversion",
      "big-law",
      "emprendimiento",
    ],
    hasContent: true,
  },
];

/* ---------------------------------------------------------------- resource library */

export type ResourceType =
  "guia" | "web-oficial" | "casos" | "libro" | "curso" | "podcast" | "newsletter" | "comunidad";

export const RESOURCE_TYPES: readonly { slug: ResourceType; label: string; one: string }[] = [
  { slug: "guia", label: "Guías", one: "Guía" },
  { slug: "web-oficial", label: "Webs oficiales", one: "Web oficial" },
  { slug: "casos", label: "Casos para practicar", one: "Caso" },
  { slug: "libro", label: "Libros", one: "Libro" },
  { slug: "curso", label: "Cursos", one: "Curso" },
  { slug: "podcast", label: "Podcasts", one: "Podcast" },
  { slug: "newsletter", label: "Newsletters", one: "Newsletter" },
  { slug: "comunidad", label: "Comunidades", one: "Comunidad" },
];

export type Resource = {
  id: string;
  title: string;
  /** Absolute URL, or a site path for our own material. */
  url: string;
  type: ResourceType;
  industries: IndustrySlug[];
  publisher: string;
  /** One factual line, taken from the cited source. */
  note: string;
  /** Preparation guides it helps with. */
  prep?: PrepSlug[];
  /** ISO date the link was last opened by a person. */
  checked: string;
};

/** Entries are taken from the consulting guide's cited sources (content/industrias/consultoria). */
export const RESOURCES: readonly Resource[] = [
  {
    id: "ie-guide-consulting",
    title: "Professional Guide: consulting",
    url: "https://ieconnects.ie.edu/CareersBachelors/guide-consulting/",
    type: "guia",
    industries: ["consultoria"],
    publisher: "IE University, Career Services",
    note: "La guía del servicio de carreras de IE sobre la consultoría como salida profesional.",
    prep: ["cv-y-carta"],
    checked: "2026-11-27",
  },
  {
    id: "consultancy-eu-top10",
    title: "Spain's top 10 strategy and management consulting firms for graduates",
    url: "https://www.consultancy.eu/news/7425/spains-top-10-strategy-and-management-consulting-firms-for-graduates",
    type: "guia",
    industries: ["consultoria"],
    publisher: "Consultancy.eu",
    note: "Las diez firmas de estrategia y gestión para recién graduados en España, según el medio.",
    checked: "2026-11-27",
  },
  {
    id: "caso-cafeteria",
    title: "Caso práctico: estimación de mercado",
    url: "/industrias/consultoria/ejercicio",
    type: "casos",
    industries: ["consultoria"],
    publisher: "Esta guía",
    note: "Un caso interactivo paso a paso, con pistas en cada decisión. Funciona sin IA y sin cuenta.",
    prep: ["entrevistas-de-caso"],
    checked: "2026-11-27",
  },
  {
    id: "bcg-womens-boot-camp",
    title: "BCG Women's Boot Camp Spain",
    url: "https://www.bcg.com/press/17april2026-impulsa-la-viii-edicion-del-bcg-womens-boot-camp-spain-para-acercar-la-consultoria-estrategica-al-talento-femenino",
    type: "web-oficial",
    industries: ["consultoria"],
    publisher: "BCG",
    note: "Para mujeres de grado y máster. Plazo de la octava edición: hasta el 26 de abril de 2026.",
    checked: "2026-11-27",
  },
  {
    id: "ow-mentorship",
    title: "International Mentorship Program: Spain",
    url: "https://www.oliverwyman.com/careers/recruiting-events/international-mentorship-program/spain.html",
    type: "web-oficial",
    industries: ["consultoria"],
    publisher: "Oliver Wyman",
    note: "De septiembre a diciembre de 2026, con plazas en Madrid.",
    checked: "2026-11-27",
  },
  {
    id: "bain-students",
    title: "Estudiantes",
    url: "https://bain.com/es-cl/careers/work-with-us/students/",
    type: "web-oficial",
    industries: ["consultoria"],
    publisher: "Bain & Company",
    note: "Prácticas para grado y posgrado, de unos días a un verano completo.",
    checked: "2026-11-27",
  },
  {
    id: "kpmg-students",
    title: "Estudiantes y recién graduados",
    url: "https://www.kpmg.com/es/es/carreras/estudiantes-recien-graduados.html",
    type: "web-oficial",
    industries: ["consultoria"],
    publisher: "KPMG España",
    note: "Prácticas de verano, prácticas de últimos cursos, plazas STEM y programa Sin Límites.",
    checked: "2026-11-27",
  },
  {
    id: "deloitte-glow-up",
    title: "Glow Up: programa de prácticas",
    url: "https://www.deloitte.com/es/es/careers/programa-de-practicas-glow-up.html",
    type: "web-oficial",
    industries: ["consultoria"],
    publisher: "Deloitte España",
    note: "El programa de prácticas de Deloitte en España.",
    checked: "2026-11-27",
  },
  {
    id: "accenture-internships",
    title: "Prácticas en Accenture",
    url: "https://www.accenture.com/es-es/careers/life-at-accenture/internships-careers",
    type: "web-oficial",
    industries: ["consultoria"],
    publisher: "Accenture España",
    note: "Convocatorias de prácticas de Accenture en España.",
    checked: "2026-11-27",
  },
  {
    id: "capgemini-elige-futuro",
    title: "Elige futuro",
    url: "https://www.capgemini.com/es-es/talento/carreras-profesionales/elige-futuro/",
    type: "web-oficial",
    industries: ["consultoria"],
    publisher: "Capgemini España",
    note: "Programa de talento junior de Capgemini en España.",
    checked: "2026-11-27",
  },
  {
    id: "ib-alantra-students",
    title: "Students & Graduates",
    url: "https://www.alantra.com/careers/students-graduates/",
    type: "web-oficial",
    industries: ["banca-de-inversion"],
    publisher: "Alantra",
    note: "Programa de analistas, prácticas largas de 6 a 12 meses y prácticas de verano de 8 a 10 semanas.",
    checked: "2026-11-27",
  },
  {
    id: "ib-santander-cib",
    title: "Graduates & early careers",
    url: "https://www.santandercib.com/about-us/careers/graduates-young-talent",
    type: "web-oficial",
    industries: ["banca-de-inversion"],
    publisher: "Santander Corporate & Investment Banking",
    note: "Programa internacional de graduados y prácticas de verano de 8 a 10 semanas.",
    prep: ["cv-y-carta"],
    checked: "2026-11-27",
  },
  {
    id: "ib-goldman-students",
    title: "Students",
    url: "https://www.goldmansachs.com/careers/students",
    type: "web-oficial",
    industries: ["banca-de-inversion"],
    publisher: "Goldman Sachs",
    note: "Punto de entrada a sus programas para estudiantes.",
    checked: "2026-11-27",
  },
  {
    id: "ib-jpm-spring-insights",
    title: "Spring Insights",
    url: "https://www.jpmorganchase.com/careers/explore-opportunities/programs/spring-insights",
    type: "web-oficial",
    industries: ["banca-de-inversion"],
    publisher: "J.P. Morgan",
    note: "Programa de primeros cursos que conecta con prácticas y programas de graduados.",
    checked: "2026-11-27",
  },
  {
    id: "ib-expansion",
    title: "Expansión",
    url: "https://www.expansion.com/",
    type: "newsletter",
    industries: ["banca-de-inversion"],
    publisher: "Expansión",
    note: "Diario económico con información de mercados, para seguir operaciones en España.",
    checked: "2026-11-27",
  },
  {
    id: "ib-funds-society",
    title: "Funds Society",
    url: "https://www.fundssociety.com/es/",
    type: "newsletter",
    industries: ["banca-de-inversion"],
    publisher: "Funds Society",
    note: "Medio de la industria de gestión de activos y patrimonios, en español.",
    checked: "2026-11-27",
  },
  {
    id: "ib-damodaran",
    title: "Damodaran Online",
    url: "https://pages.stern.nyu.edu/~adamodar/",
    type: "guia",
    industries: ["banca-de-inversion"],
    publisher: "NYU Stern",
    note: "Página de Aswath Damodaran con datos y materiales de valoración.",
    prep: ["entrevistas-tecnicas"],
    checked: "2026-11-27",
  },
  {
    id: "ib-mergers-inquisitions",
    title: "Mergers & Inquisitions",
    url: "https://mergersandinquisitions.com/",
    type: "guia",
    industries: ["banca-de-inversion"],
    publisher: "Mergers & Inquisitions",
    note: "Blog de carreras en banca de inversión, en inglés. Vende cursos.",
    prep: ["entrevistas-tecnicas"],
    checked: "2026-11-27",
  },
  {
    id: "ib-cfi",
    title: "Corporate Finance Institute",
    url: "https://corporatefinanceinstitute.com/",
    type: "curso",
    industries: ["banca-de-inversion"],
    publisher: "Corporate Finance Institute",
    note: "Cursos de finanzas corporativas y modelización, en inglés. Hay contenido de pago.",
    prep: ["pruebas-de-modelizacion"],
    checked: "2026-11-27",
  },
  {
    id: "ib-ie-finance-clubs",
    title: "IE Finance Clubs",
    url: "https://ieconnects.ie.edu/iefinanceclubs/",
    type: "comunidad",
    industries: ["banca-de-inversion"],
    publisher: "IE University",
    note: "Clubes de finanzas de estudiantes de IE.",
    prep: ["networking"],
    checked: "2026-11-27",
  },
  {
    id: "ib-navarra-investment-society",
    title: "Investment Society",
    url: "https://www.unav.edu/web/investment-society/actividades",
    type: "comunidad",
    industries: ["banca-de-inversion"],
    publisher: "Universidad de Navarra",
    note: "Sociedad de estudiantes de inversión con página de actividades.",
    prep: ["networking"],
    checked: "2026-11-27",
  },
  {
    id: "ib-cfa-spain",
    title: "CFA Society Spain",
    url: "https://www.cfasociety.org/spain/home",
    type: "comunidad",
    industries: ["banca-de-inversion"],
    publisher: "CFA Society Spain",
    note: "Página de la sociedad local del CFA Institute.",
    prep: ["networking"],
    checked: "2026-11-27",
  },
  {
    id: "bl-ley-34-2006",
    title: "Ley 34/2006 sobre el acceso a las profesiones de la Abogacía y la Procura",
    url: "https://www.boe.es/buscar/act.php?id=BOE-A-2006-18870",
    type: "web-oficial",
    industries: ["big-law"],
    publisher: "Boletín Oficial del Estado",
    note: "Texto consolidado: título, formación especializada, prácticas externas y evaluación.",
    checked: "2026-11-27",
  },
  {
    id: "bl-orden-2026",
    title: "Orden PJC/298/2026: convocatoria del examen de acceso a la abogacía",
    url: "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-7323",
    type: "web-oficial",
    industries: ["big-law"],
    publisher: "Boletín Oficial del Estado",
    note: "Formato, puntuación y programa de la prueba de 2026.",
    checked: "2026-11-27",
  },
  {
    id: "bl-uria-proceso",
    title: "Proceso de selección",
    url: "https://www.uria.com/es/talento/proceso",
    type: "web-oficial",
    industries: ["big-law"],
    publisher: "Uría Menéndez",
    note: "Fases de selección, pruebas escritas y entrevistas con socio o counsel.",
    prep: ["cv-y-carta"],
    checked: "2026-11-27",
  },
  {
    id: "bl-cuatrecasas-practicas",
    title: "Programas de prácticas",
    url: "https://www.cuatrecasas.com/es/spain/unete/programas-de-practicas",
    type: "web-oficial",
    industries: ["big-law"],
    publisher: "Cuatrecasas",
    note: "Prácticas de grado, del Máster de Acceso y en departamentos de organización.",
    checked: "2026-11-27",
  },
  {
    id: "bl-perezllorca-talento",
    title: "Talento: por qué somos únicos",
    url: "https://www.perezllorca.com/es-mx/talento/",
    type: "web-oficial",
    industries: ["big-law"],
    publisher: "Pérez-Llorca",
    note: "Rotaciones por tres equipos en quince meses y plan de formación TESEO.",
    checked: "2026-11-27",
  },
  {
    id: "bl-gap-verano",
    title: "Prácticas de verano",
    url: "https://ga-p.com/empleo/practicas-de-verano/",
    type: "web-oficial",
    industries: ["big-law"],
    publisher: "Gómez-Acebo & Pombo",
    note: "Prácticas de verano para estudiantes de grado en penúltimo o último año.",
    checked: "2026-11-27",
  },
  {
    id: "bl-aoshearman-students",
    title: "Students and graduates (Spain)",
    url: "https://www.aoshearman.com/careers/spain/students-and-graduates",
    type: "web-oficial",
    industries: ["big-law"],
    publisher: "A&O Shearman",
    note: "Programa de verano y contrato de formación en Madrid, con calendario.",
    checked: "2026-11-27",
  },
  {
    id: "bl-freshfields-graduates",
    title: "Graduates (Spain)",
    url: "https://www.freshfields.com/en/your-career/spain/legal-services/graduates",
    type: "web-oficial",
    industries: ["big-law"],
    publisher: "Freshfields",
    note: "Prácticas en Madrid, extracurriculares y curriculares.",
    checked: "2026-11-27",
  },
  {
    id: "bl-signium-ufv",
    title: "Estudio salarial del sector legal (Signium con la UFV), 2025",
    url: "https://forbes.es/economia/873961/los-salarios-medios-de-los-abogados-espanoles-varian-desde-18-000-hasta-152-000-euros-segun-signium/",
    type: "guia",
    industries: ["big-law"],
    publisher: "Forbes España",
    note: "Medias de retribución por nivel en despachos de España.",
    checked: "2026-11-27",
  },
  {
    id: "bl-elsa-spain",
    title: "ELSA Spain",
    url: "https://elsaspain.org/",
    type: "comunidad",
    industries: ["big-law"],
    publisher: "ELSA Spain",
    note: "Asociación de estudiantes de Derecho con grupos locales y competiciones.",
    prep: ["networking"],
    checked: "2026-11-27",
  },
];

/* ---------------------------------------------------------------- helpers */

/** The engine's name for an industry, or `undefined` when the engine has no rules for it yet. */
export function engineIndustry(slug: string): RustIndustry | undefined {
  return getIndustry(slug)?.rust;
}

export const industryHref = (slug: string) => `/industrias/${slug}`;
export const pageHref = (industry: string, page: string) => `/industrias/${industry}/${page}`;
/**
 * Guides live under `/preparacion/guias/<slug>`. `cv-y-carta` is the exception: it became the CV
 * block (`/preparacion/cv`), which keeps the slug so existing `prep` references still resolve.
 */
export const prepHref = (slug: string) =>
  slug === "cv-y-carta" ? "/preparacion/cv" : `/preparacion/guias/${slug}`;

export function getIndustry(slug: string): Industry | undefined {
  return INDUSTRIES.find((i) => i.slug === slug);
}

export function getPrepGuide(slug: string): PrepGuide | undefined {
  return PREP_GUIDES.find((g) => g.slug === slug);
}

export type PageKind = "section" | "segment";

/** A section or segment of an industry, with its kind. */
export function getPage(
  industry: Industry,
  slug: string,
): { page: Page; kind: PageKind } | undefined {
  // An old slug resolves to the chapter that replaced it, so links written before the move keep
  // their label. The route still redirects them (308).
  const current = legacySection(industry.slug, slug) ?? slug;
  const section = industry.sections.find((s) => s.slug === current);
  if (section) return { page: section, kind: "section" };
  const segment = industry.segments.find((s) => s.slug === slug);
  return segment ? { page: segment, kind: "segment" } : undefined;
}

export type Link = { href: string; title: string; summary?: string };

/**
 * Previous and next along the reading path: hub -> sections in order. A segment page goes back
 * to the hub and forward to the industry's first section.
 */
export function neighbours(industry: Industry, slug: string): { prev?: Link; next?: Link } {
  const hub: Link = { href: industryHref(industry.slug), title: industry.title };
  const toLink = (p: Page): Link => ({
    href: pageHref(industry.slug, p.slug),
    title: p.title,
    summary: p.summary,
  });
  const i = industry.sections.findIndex((s) => s.slug === slug);
  if (i === -1) {
    const first = industry.sections[0];
    return { prev: hub, next: first ? toLink(first) : undefined };
  }
  const prev = industry.sections[i - 1];
  const next = industry.sections[i + 1];
  return { prev: prev ? toLink(prev) : hub, next: next ? toLink(next) : undefined };
}

/** Pages across the site that link a preparation guide to industry pages that use it. */
export function pagesForPrep(slug: PrepSlug): (Link & { industry: Industry })[] {
  const out: (Link & { industry: Industry })[] = [];
  for (const industry of INDUSTRIES) {
    for (const p of [...industry.segments, ...industry.sections]) {
      if (p.prep?.includes(slug)) {
        out.push({
          industry,
          href: pageHref(industry.slug, p.slug),
          title: p.title,
          summary: p.summary,
        });
      }
    }
  }
  return out;
}

/**
 * "Related" for a page: the preparation guides it feeds, plus the other industries that share
 * them. Never links to the page itself or its own industry hub.
 */
export function related(industry: Industry, page?: Page): Link[] {
  const guides = page?.prep?.length
    ? PREP_GUIDES.filter((g) => page.prep!.includes(g.slug))
    : PREP_GUIDES.filter((g) => g.industries.includes(industry.slug)).slice(0, 3);
  const links: Link[] = guides.map((g) => ({
    href: prepHref(g.slug),
    title: g.title,
    summary: "Guía de preparación",
  }));
  const seen = new Set<string>([industry.slug]);
  for (const g of guides) {
    for (const slug of g.industries) {
      if (seen.has(slug)) continue;
      seen.add(slug);
      const other = getIndustry(slug);
      if (other) {
        links.push({
          href: industryHref(other.slug),
          title: other.title,
          summary: `También usa: ${g.title.toLowerCase()}`,
        });
      }
    }
  }
  return links.slice(0, 5);
}

export function resourcesFor(filter: { industry?: string; type?: string; prep?: string }) {
  return RESOURCES.filter(
    (r) =>
      (!filter.industry || r.industries.includes(filter.industry as IndustrySlug)) &&
      (!filter.type || r.type === filter.type) &&
      (!filter.prep || r.prep?.includes(filter.prep as PrepSlug)),
  );
}
