import { ROUTES } from "@/components/ui/site-data";

/**
 * The tools on the home, in the order a newcomer meets them. Each has a real screenshot of the
 * running app with fictional data, light and dark, in `public/photos/tools/<id>-<theme>.jpg`
 * (1200 x 750, taken by `capture-screens.mjs` in this folder). Text about a tool restates what
 * its page says; check it there when the tool changes.
 */
export type HomeTool = {
  id: string;
  name: string;
  /** One line in the list. */
  line: string;
  /** Two or three sentences next to the screenshot. */
  text: string;
  href: string;
  cta: string;
  /** Alt text: what the screenshot shows. */
  alt: string;
  /** The screenshot shows invented data (a fictional CV, applications or postings). */
  sample: boolean;
};

export const SCREEN = { width: 1200, height: 750 } as const;

export const screenSrc = (id: string, theme: "light" | "dark") =>
  `/photos/tools/${id}-${theme}.jpg`;

export const HOME_TOOLS: HomeTool[] = [
  {
    id: "encaje",
    name: "Encaje",
    line: "Qué industrias y ofertas encajan con tu CV.",
    text: "Sube tu CV y revisa lo que detectamos, como habilidades y ciudades. Encaje ordena las industrias y las ofertas por lo bien que encajan contigo, y te dice por qué. Tu CV se lee en tu navegador y no se sube a ningún sitio.",
    href: ROUTES.fit,
    cta: "Probar Encaje",
    alt: "Encaje con un CV ficticio: ofertas de ejemplo ordenadas para ti, cada una con sus motivos.",
    sample: true,
  },
  {
    id: "cv",
    name: "Revisar CV",
    line: "Comentarios sección a sección, con tu propia clave.",
    text: "Pega tu CV y recibe comentarios sección a sección con tu propia clave de IA. Antes de enviar ves exactamente qué texto sale de tu navegador.",
    href: ROUTES.cv,
    cta: "Revisar mi CV",
    alt: "Revisar CV con un CV ficticio leído por secciones, la elección de sector y la de proveedor de IA.",
    sample: true,
  },
  {
    id: "candidaturas",
    name: "Candidaturas",
    line: "Un tablero para seguir cada solicitud.",
    text: "Apunta cada candidatura y muévela de fase: me interesa, enviada, pruebas, entrevista, oferta. Ves de un vistazo qué fecha se acerca y qué te toca hacer.",
    href: ROUTES.tracker,
    cta: "Abrir Candidaturas",
    alt: "Candidaturas con datos ficticios: totales, tasa de respuesta y próximos pasos de los siguientes 14 días.",
    sample: true,
  },
  {
    id: "calendario",
    name: "Calendario",
    line: "Cuándo abre cada programa, con su web oficial.",
    text: "Los programas de prácticas y graduados de las firmas de las guías, con enlace a su web oficial. Si una fecha no está publicada, lo decimos en vez de inventarla.",
    href: ROUTES.calendar,
    cta: "Ver el calendario",
    alt: "El calendario: los programas que seguimos por industria, cada uno con enlace a su web oficial.",
    sample: false,
  },
  {
    id: "ofertas",
    name: "Ofertas",
    line: "Prácticas y puestos junior, con el anuncio original.",
    text: "Ofertas de prácticas y primer empleo de fuentes oficiales, filtrables por industria y ciudad. Cada una enlaza al anuncio original.",
    href: ROUTES.offers,
    cta: "Ver ofertas",
    alt: "Ofertas de ejemplo de empresas ficticias, con ciudad, fuente y botón para añadirlas a candidaturas.",
    sample: true,
  },
  {
    id: "practica",
    name: "Práctica con IA",
    line: "Ensaya un caso o una entrevista antes de la real.",
    text: "Elige qué quieres practicar y ensaya con tu propia clave de IA, que se queda en tu navegador.",
    href: ROUTES.practice,
    cta: "Empezar a practicar",
    alt: "La pantalla de práctica: qué se queda en tu navegador y la elección de proveedor de IA.",
    sample: false,
  },
];
