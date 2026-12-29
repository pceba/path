import type { IconName } from "@/components/icons";
import { ROUTES } from "@/components/ui/site-data";

/**
 * The tools on the home, in the order a newcomer meets them: know the firms, see where you fit,
 * prepare, apply. Each one shows a small view made of the site's real components (`previews.tsx`),
 * so it cannot go out of date the way a screenshot does. Text about a tool restates what its page
 * says; check it there when the tool changes.
 */
export type HomeToolId =
  "empresas" | "encaje" | "cv" | "practica" | "calendario" | "ofertas" | "candidaturas";

export type HomeTool = {
  id: HomeToolId;
  icon: IconName;
  name: string;
  /** One line in the list. */
  line: string;
  /** One or two sentences under the view. */
  text: string;
  href: string;
  cta: string;
  /** Text alternative of the view. */
  alt: string;
  /** The view shows an invented case (a CV, applications or postings). */
  sample: boolean;
};

export const HOME_TOOLS: readonly HomeTool[] = [
  {
    id: "empresas",
    icon: "building",
    name: "Empresas",
    line: "Quién es cada una y cómo se entra.",
    text: "Una ficha por empresa: a qué se dedica, dónde está en España, qué programas tiene y qué conviene preparar. Cada dato con su fuente.",
    href: ROUTES.companies,
    cta: "Ver empresas",
    alt: "Seis fichas de empresas con su logo, el tipo de empresa y sus ciudades en España.",
    sample: false,
  },
  {
    id: "encaje",
    icon: "fit",
    name: "Encaje",
    line: "Qué industrias y ofertas van contigo.",
    text: "Sube tu CV y Encaje ordena industrias y ofertas según lo que ya tienes, y te dice por qué. Tu CV se lee en tu navegador y no se sube a ningún sitio.",
    href: ROUTES.fit,
    cta: "Probar Encaje",
    alt: "Ejemplo de Encaje: cuatro industrias ordenadas y los motivos por los que encaja una oferta.",
    sample: true,
  },
  {
    id: "cv",
    icon: "cv",
    name: "Revisar CV",
    line: "Comentarios sección a sección.",
    text: "Pega tu CV y recibe comentarios con tu propia clave de IA. Antes de enviar ves exactamente qué texto sale de tu navegador.",
    href: ROUTES.cvReview,
    cta: "Revisar mi CV",
    alt: "Ejemplo de revisión: una frase del CV marcada, el comentario y una propuesta mejor.",
    sample: true,
  },
  {
    id: "practica",
    icon: "practice",
    name: "Práctica con IA",
    line: "Ensaya la entrevista antes de la real.",
    text: "Elige qué quieres practicar y ensaya con tu propia clave de IA, que se queda en tu navegador. Al acabar ves tu puntuación por criterio.",
    href: ROUTES.practiceAi,
    cta: "Empezar a practicar",
    alt: "Ejemplo de práctica: una conversación sobre un caso y la puntuación por criterios.",
    sample: true,
  },
  {
    id: "calendario",
    icon: "calendar",
    name: "Calendario",
    line: "Cuándo abre cada programa.",
    text: "Los programas de prácticas y graduados de las firmas de las guías, con enlace a su web oficial. Si una fecha no está publicada, lo decimos en vez de inventarla.",
    href: ROUTES.calendar,
    cta: "Ver el calendario",
    alt: "Cinco programas del calendario, cada uno con el logo de la empresa y lo que dice su web.",
    sample: false,
  },
  {
    id: "ofertas",
    icon: "offers",
    name: "Ofertas",
    line: "Prácticas y puestos junior.",
    text: "Ofertas de prácticas y primer empleo de fuentes oficiales, filtrables por industria y ciudad. Cada una enlaza al anuncio original.",
    href: ROUTES.offers,
    cta: "Ver ofertas",
    alt: "Ejemplo de la lista de ofertas: puesto, empresa, ciudad y nivel.",
    sample: true,
  },
  {
    id: "candidaturas",
    icon: "tracker",
    name: "Candidaturas",
    line: "Un tablero para cada solicitud.",
    text: "Apunta cada candidatura y muévela de fase. Ves de un vistazo qué fecha se acerca y qué te toca hacer.",
    href: ROUTES.tracker,
    cta: "Abrir Candidaturas",
    alt: "Ejemplo del tablero: tres candidaturas en fases distintas, cada una con su próximo paso.",
    sample: true,
  },
];
