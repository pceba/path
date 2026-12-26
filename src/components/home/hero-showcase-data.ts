import type { IndustrySlug } from "../../../content/catalog";

export type ShowcaseMetric = {
  label: string;
  value: string;
  detail: string;
  sourceLabel: string;
  sourceHref: string;
};

export type ShowcaseItem = {
  slug: IndustrySlug;
  /** Short tab label that fits cleanly on a single row at 375 px. */
  tabLabel: string;
  fullTitle: string;
  index: string;
  sourcesLabel: string;
  headline: string;
  /** First metric is displayed prominently (compensation); the next two sit side by side. */
  metrics: readonly [ShowcaseMetric, ShowcaseMetric, ShowcaseMetric];
  firms: readonly string[];
  guideHref: string;
  guideLabel: string;
  exerciseHref: string;
  exerciseLabel: string;
};

/**
 * Cited Spanish snapshots shown in the home Hero showcase.
 *
 * Every figure, window and firm list here mirrors verified chapters under
 * `content/industrias/<slug>/` (AGENTS.md rule 8) and links straight to the
 * chapter that holds its primary source.
 */
export const HERO_SHOWCASE: readonly ShowcaseItem[] = [
  {
    slug: "consultoria",
    tabLabel: "Consultoría",
    fullTitle: "Consultoría",
    index: "01",
    sourcesLabel: "28 fuentes, dic 2026",
    headline: "Estrategia, gestión y tecnología en España",
    metrics: [
      {
        label: "Suelo legal en España (BOE 2026)",
        value: "18.210–31.021 €",
        detail: "XIX Convenio Área 4 (bruto anual). Estrategia paga por encima del convenio.",
        sourceLabel: "BOE-A-2026-9024",
        sourceHref: "/industrias/consultoria/sueldos",
      },
      {
        label: "Proceso de selección",
        value: "CV, test online, casos y fit",
        detail: "Solve (McKinsey), Sova o TestGorilla (Bain) y rondas de caso.",
        sourceLabel: "Webs oficiales",
        sourceHref: "/industrias/consultoria/proceso",
      },
      {
        label: "Ventanas publicadas",
        value: "Prácticas todo el año",
        detail: "BCG continuo; Boot Camp en junio; Oliver Wyman de sep a dic.",
        sourceLabel: "Calendario citado",
        sourceHref: "/industrias/consultoria/proceso",
      },
    ],
    firms: ["McKinsey", "BCG", "Bain", "Oliver Wyman", "Big Four", "Accenture"],
    guideHref: "/industrias/consultoria",
    guideLabel: "Leer guía de Consultoría",
    exerciseHref: "/industrias/consultoria/ejercicio",
    exerciseLabel: "Practicar caso",
  },
  {
    slug: "banca-de-inversion",
    tabLabel: "Banca",
    fullTitle: "Banca de inversión",
    index: "02",
    sourcesLabel: "15 fuentes, dic 2026",
    headline: "M&A, mercados de capitales y asesoramiento",
    metrics: [
      {
        label: "Analista en España (base + bonus)",
        value: "45–65K € + 10–40 %",
        detail: "M&A nacional (45–50K) e internacional (50–65K). Estimación, no oferta.",
        sourceLabel: "Michael Page 2026",
        sourceHref: "/industrias/banca-de-inversion/sueldos",
      },
      {
        label: "Evaluación técnica",
        value: "DCF, múltiplos y LBO",
        detail: "Valoración, contabilidad y rigor analítico en español e inglés.",
        sourceLabel: "Rothschild & Co",
        sourceHref: "/industrias/banca-de-inversion/proceso",
      },
      {
        label: "Ventanas publicadas",
        value: "Ago–sep y off-cycle",
        detail: "Santander CIB en ago–sep; verano 8–10 sem.; Alantra y GS continuo.",
        sourceLabel: "Notas oficiales",
        sourceHref: "/industrias/banca-de-inversion/proceso",
      },
    ],
    firms: ["Santander CIB", "BBVA CIB", "Rothschild & Co", "Goldman Sachs", "Alantra"],
    guideHref: "/industrias/banca-de-inversion",
    guideLabel: "Leer guía de Banca",
    exerciseHref: "/industrias/banca-de-inversion/ejercicio",
    exerciseLabel: "Ejercicio de valoración",
  },
  {
    slug: "big-law",
    tabLabel: "Big Law",
    fullTitle: "Big Law",
    index: "03",
    sourcesLabel: "13 fuentes, dic 2026",
    headline: "Derecho de los negocios en grandes despachos",
    metrics: [
      {
        label: "Media bruta en despachos (2025)",
        value: "46.026 € júnior",
        detail: "1–3 años (43.410 € fijo + 2.616 € variable); becario: 18.276 €.",
        sourceLabel: "Signium / UFV",
        sourceHref: "/industrias/big-law/sueldos",
      },
      {
        label: "Acceso y pruebas",
        value: "Grado, Máster y Estado",
        detail: "Uría detalla inglés (80 min), redacción, test jurídico (70 preg.) y socio.",
        sourceLabel: "BOE + Uría",
        sourceHref: "/industrias/big-law/proceso",
      },
      {
        label: "Ventanas publicadas",
        value: "Continuo y verano feb–abr",
        detail: "Uría y Freshfields todo el año; vacation scheme de A&O en feb–abr.",
        sourceLabel: "Webs de talento",
        sourceHref: "/industrias/big-law/proceso",
      },
    ],
    firms: ["Uría Menéndez", "Cuatrecasas", "Pérez-Llorca", "A&O Shearman", "Freshfields"],
    guideHref: "/industrias/big-law",
    guideLabel: "Leer guía de Big Law",
    exerciseHref: "/industrias/big-law/ejercicio",
    exerciseLabel: "Caso mercantil",
  },
  {
    slug: "inteligencia-artificial",
    tabLabel: "IA & Data",
    fullTitle: "IA y Data Science",
    index: "04",
    sourcesLabel: "14 fuentes, dic 2026",
    headline: "ML Engineering, modelos aplicados y datos en España",
    metrics: [
      {
        label: "Suelo legal TIC en España (BOE 2026)",
        value: "17.819–30.904 €",
        detail: "XIX Convenio Área 3 (14 pagas). Producto y hubs pagan por encima.",
        sourceLabel: "BOE-A-2026-9024",
        sourceHref: "/industrias/inteligencia-artificial/sueldos",
      },
      {
        label: "Proceso técnico",
        value: "Portfolio, código y diseño ML",
        detail: "Python, SQL, arquitectura RAG y normas sobre IA en BCG y Bain.",
        sourceLabel: "BCG + Bain",
        sourceHref: "/industrias/inteligencia-artificial/proceso",
      },
      {
        label: "Empleadores citados",
        value: "Hubs, consultoras y público",
        detail: "BCG X (>600 en Madrid y BCN), BSC AI Factory y convocatorias AESIA.",
        sourceLabel: "BSC + AESIA",
        sourceHref: "/industrias/inteligencia-artificial/empresas",
      },
    ],
    firms: ["BSC-CNS", "AESIA", "BCG X", "Deloitte", "Capgemini", "Accenture"],
    guideHref: "/industrias/inteligencia-artificial",
    guideLabel: "Leer guía de IA",
    exerciseHref: "/industrias/inteligencia-artificial/ejercicio",
    exerciseLabel: "Diseño RAG",
  },
];
