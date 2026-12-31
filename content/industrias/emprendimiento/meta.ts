import type { Source } from "@/components/ui/Sources";

/** Front matter shared by every Entrepreneurship guide chapter (AGENTS.md rule 8). */
export const meta = {
  reviewer: "pendiente",
  reviewed_at: "2026-12-26",
  next_review: "2027-06-26",
} as const;

/** Numbered sources: `<Cite n={1} />` points at sources[0], and so on. */
export const sources: Source[] = [
  {
    title:
      "Ley 28/2022, de 21 de diciembre, de fomento del ecosistema de las empresas emergentes (Ley de Startups)",
    url: "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2022-21739",
    publisher: "Boletín Oficial del Estado (BOE)",
    accessed: "2026-12-26",
  },
  {
    title:
      "Ley 18/2022, de 28 de septiembre, de creación y crecimiento de empresas (Ley Crea y Crece)",
    url: "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2022-15818",
    publisher: "Boletín Oficial del Estado (BOE)",
    accessed: "2026-12-26",
  },
  {
    title: "ENISA: Financiación pública y certificación de empresas emergentes",
    url: "https://www.enisa.es/",
    publisher: "ENISA (Empresa Nacional de Innovación)",
    accessed: "2026-12-26",
  },
  {
    title: "Plataforma ONE: Oficina Nacional de Emprendimiento",
    url: "https://one.gob.es/es",
    publisher: "Oficina Nacional de Emprendimiento (ONE)",
    accessed: "2026-12-26",
  },
  {
    title: "Lanzadera: Aceleradora de Empresas (Marina de Empresas)",
    url: "https://lanzadera.es/",
    publisher: "Lanzadera",
    accessed: "2026-12-26",
  },
  {
    title: "ICEX Invest in Spain: Rising UP in Spain e INNOVA Invest",
    url: "https://www.investinspain.org/es/index",
    publisher: "ICEX Invest in Spain",
    accessed: "2026-12-26",
  },
  {
    title: "Samaipata: venture capital en Europa y Madrid",
    url: "https://www.samaipata.vc/",
    publisher: "Samaipata",
    accessed: "2026-12-26",
  },
  {
    title: "Adara Ventures: deep tech venture capital",
    url: "https://www.adara.vc/",
    publisher: "Adara Ventures",
    accessed: "2026-12-26",
  },
  {
    title: "Nauta Capital: early-stage B2B software VC",
    url: "https://www.nautacapital.com/",
    publisher: "Nauta Capital",
    accessed: "2026-12-26",
  },
  {
    title:
      "Actualización de tablas salariales 2026-2027 del XIX Convenio colectivo estatal de empresas de consultoría y TI (Resolución de 13 de abril de 2026)",
    url: "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-9024",
    publisher: "Boletín Oficial del Estado (BOE)",
    accessed: "2026-12-04",
  },
];

/** Items that still need primary verification or named founder/operator review. */
export const todoVerify = [
  "sueldos: statutory TIC minimum tables (BOE-A-2026-9024) and Startup Law stock-option tax exemptions (BOE-A-2022-21739) are verified; independent Spanish startup founder and early-employee salary surveys remain open.",
  "empresas: regional public accelerators and university incubators across autonomous communities need individual primary-page verification before listing intake dates.",
  "el-trabajo: startup working hours and early-stage survival rates vary widely and lack a single uniform Spanish public survey.",
  "review: assign a named Spain-based founder or early-stage operator reviewer before promoting reviewer from pendiente and enabling search indexing.",
] as const;
