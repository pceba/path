import {
  INDUSTRIES,
  industryHref,
  pageHref,
  PREP_GUIDES,
  prepHref,
} from "../../../content/catalog";
import { COMPANY_NAMES } from "@/lib/companies/names";
import { ROUTES } from "../ui/site-data";
import { linksOf, resolvePillars } from "./nav-menus";

/**
 * Items of the command palette: everything a visitor can navigate to. The four pillars come from
 * the same navigation data as the header (`site-data.ts`), the industries, their chapters and the
 * guides from the catalog, so a new page shows up with no extra work. Pure functions, unit-tested.
 */
export type PaletteGroup =
  | "Empezar"
  | "Industrias"
  | "Guías de industria"
  | "Preparación"
  | "Oportunidades"
  | "Empresas"
  | "Comunidad"
  | "Cuenta"
  | "Legal"
  | "Acciones";

export type PaletteItem = {
  id: string;
  group: PaletteGroup;
  title: string;
  /** Second line: where it lives or what it does. */
  hint: string;
  /** Navigation target. Items without `href` are actions handled by the palette. */
  href?: string;
  /** Extra words that should find the item. */
  keywords?: string;
};

/** Words people type that the title and the line do not contain. */
const KEYWORDS: Record<string, string> = {
  [ROUTES.start]: "triaje comenzar empezar",
  [ROUTES.industries]: "mapa sectores comparar",
  [ROUTES.diagnostic]: "test quiz",
  [ROUTES.prep]: "preparar procesos",
  [ROUTES.cvBlock]: "curriculum carta plantillas ats",
  [ROUTES.cvReview]: "curriculum cv ia clave byok",
  [ROUTES.exercises]: "casos modelizacion flashcards calculo",
  [ROUTES.questionBank]: "rubrica entrevista",
  [ROUTES.study]: "plan estudio racha flashcards apuntes notas repaso entrevista",
  [ROUTES.practiceAi]: "entrevista simulador clave byok",
  [ROUTES.resources]: "libros podcasts biblioteca",
  [ROUTES.offers]: "empleo trabajo practicas junior",
  [ROUTES.fit]: "cv curriculum",
  [ROUTES.calendar]: "plazos fechas programas",
  [ROUTES.tracker]: "kanban solicitudes tablero",
  [ROUTES.alerts]: "email avisos",
  [ROUTES.peerPractice]: "pareja entrevistas compañero",
  [ROUTES.associations]: "clubes",
  [ROUTES.retoPath]: "reto competicion casos clubes campus",
  [ROUTES.universities]: "campus universidad",
  [ROUTES.contribute]: "colaborar revisar fuentes",
  [ROUTES.editorialBoard]: "fuentes rigor revisores metodo",
  [ROUTES.companies]: "firmas perfiles fichas directorio empleadores",
  [ROUTES.forCompanies]: "patrocinio firmas empleadores piloto",
};

const key = (href: string, label: string) => `${href}|${label}`;

export function buildPaletteItems(): PaletteItem[] {
  const items: PaletteItem[] = [];
  const seen = new Set<string>();
  const add = (item: PaletteItem) => {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    items.push(item);
  };

  add({
    id: "empezar",
    group: "Empezar",
    title: "Empezar",
    hint: "¿En qué punto estás? Te llevamos a lo siguiente.",
    href: ROUTES.start,
    keywords: KEYWORDS[ROUTES.start],
  });

  for (const pillar of resolvePillars()) {
    const group = pillar.label as PaletteGroup;
    for (const l of linksOf(pillar)) {
      const industry = INDUSTRIES.find((i) => industryHref(i.slug) === l.href);
      add({
        id: industry ? `industry-${industry.slug}` : `nav-${key(l.href, l.label)}`,
        group,
        title: l.label,
        hint: l.text,
        href: l.href,
        keywords: KEYWORDS[l.href],
      });
    }
    // Pages that live inside a pillar but have no menu entry of their own.
    if (pillar.id === "industrias") {
      for (const i of INDUSTRIES) {
        for (const p of [...i.sections, ...i.segments]) {
          add({
            id: `page-${i.slug}-${p.slug}`,
            group: "Guías de industria",
            title: `${i.title}: ${p.title}`,
            hint: p.summary,
            href: pageHref(i.slug, p.slug),
          });
        }
      }
    }
    if (pillar.id === "preparacion") {
      add({
        id: "revisar-cv",
        group,
        title: "Revisar CV",
        hint: "Comentarios sección a sección con tu propia clave.",
        href: ROUTES.cvReview,
        keywords: KEYWORDS[ROUTES.cvReview],
      });
      for (const g of PREP_GUIDES) {
        add({
          id: `prep-${g.slug}`,
          group,
          title: g.title,
          hint: g.summary,
          href: prepHref(g.slug),
        });
      }
    }
    if (pillar.id === "oportunidades") {
      add({
        id: "path-semanal",
        group,
        title: "Path Semanal",
        hint: "Newsletter semanal de ventanas, eventos y datos con fuente.",
        href: ROUTES.semanal,
        keywords: "newsletter boletin domingo semanal",
      });
      for (const [slug, name, kind, also] of COMPANY_NAMES) {
        add({
          id: `company-${slug}`,
          group: "Empresas",
          title: name,
          hint: `${kind}. Qué hace y cómo se entra.`,
          href: `${ROUTES.companies}/${slug}`,
          keywords: also,
        });
      }
    }
    if (pillar.id === "comunidad") {
      add({
        id: "reto-path",
        group,
        title: "Reto Path",
        hint: "Competiciones universitarias de casos co-organizadas con clubes.",
        href: ROUTES.retoPath,
        keywords: KEYWORDS[ROUTES.retoPath],
      });
      add({
        id: "consejo-editorial",
        group,
        title: "Consejo editorial",
        hint: "Cómo revisamos las guías, las fuentes y los criterios editoriales.",
        href: ROUTES.editorialBoard,
        keywords: KEYWORDS[ROUTES.editorialBoard],
      });
      add({
        id: "para-empresas",
        group,
        title: "Para empresas",
        hint: "Patrocinio ético y colaboración con firmas y empleadores.",
        href: ROUTES.forCompanies,
        keywords: KEYWORDS[ROUTES.forCompanies],
      });
    }
  }

  add({
    id: "entrar",
    group: "Cuenta",
    title: "Entrar",
    hint: "Con enlace al correo, sin contraseña.",
    href: ROUTES.signIn,
    keywords: "login iniciar sesion",
  });
  add({
    id: "crear-cuenta",
    group: "Cuenta",
    title: "Crear cuenta",
    hint: "Para guardar candidaturas y recibir alertas.",
    href: ROUTES.signUp,
    keywords: "registro registrarse",
  });
  add({
    id: "cuenta",
    group: "Cuenta",
    title: "Mi cuenta",
    hint: "Tus datos, tus alertas y tu exportación.",
    href: ROUTES.account,
  });
  add({
    id: "cuenta-alertas",
    group: "Cuenta",
    title: "Gestionar alertas",
    hint: "Ajusta o pausa los avisos de tu cuenta.",
    href: ROUTES.accountAlerts,
  });
  add({
    id: "cuenta-practica",
    group: "Cuenta",
    title: "Perfil de práctica",
    hint: "Tu perfil y tus franjas para practicar en pareja (18+).",
    href: ROUTES.accountPractice,
  });

  for (const [id, title, href] of [
    ["privacidad", "Privacidad", ROUTES.privacy],
    ["terminos", "Términos de uso", ROUTES.terms],
    ["cookies", "Cookies", ROUTES.cookies],
    ["aviso-legal", "Aviso legal", ROUTES.legalNotice],
    ["accesibilidad", "Accesibilidad", ROUTES.accessibility],
    ["patrocinio", "Patrocinio", ROUTES.sponsorship],
  ] as const) {
    add({ id, group: "Legal", title, hint: "Páginas legales de Path.", href });
  }

  add({
    id: "copiar-enlace",
    group: "Acciones",
    title: "Copiar enlace de esta página",
    hint: "Lo copia al portapapeles",
    keywords: "compartir url",
  });
  return items;
}

/** Lowercase and strip accents so "preparacion" finds "Preparación". */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/**
 * Every word of the query must appear in the title, hint or keywords. Title matches rank first
 * (a match at the start of the title first of all), then the exact keywords ("BCG"); the catalog
 * order breaks ties.
 */
export function searchPalette(items: readonly PaletteItem[], query: string): PaletteItem[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [...items];
  const scored: { item: PaletteItem; score: number; index: number }[] = [];
  items.forEach((item, index) => {
    const title = normalize(item.title);
    const keywords = normalize(item.keywords ?? "").split(/\s+/);
    const rest = normalize(`${item.hint} ${item.keywords ?? ""}`);
    let score = 0;
    for (const w of words) {
      if (title.startsWith(w)) score += 4;
      else if (title.split(/[\s:]+/).some((t) => t.startsWith(w))) score += 3;
      else if (title.includes(w) || keywords.includes(w)) score += 2;
      else if (rest.includes(w)) score += 1;
      else return;
    }
    scored.push({ item, score, index });
  });
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.map((s) => s.item);
}
