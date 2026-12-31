import type { Source } from "@/components/ui/Sources";

/** Front matter shared by every data science section (AGENTS.md rule 8). */
export const meta = {
  reviewer: "pendiente",
  reviewed_at: "2026-12-04",
  next_review: "2027-06-04",
} as const;

/** Numbered sources: `<Cite n={1} />` points at sources[0], and so on. */
export const sources: Source[] = [
  {
    title: "Datos sectoriales 2025 (La consultoría española en cifras)",
    url: "https://aecconsultoras.com/",
    publisher: "Asociación Española de Empresas de Consultoría (AEC)",
    accessed: "2026-12-03",
  },
  {
    title:
      "XIX Convenio colectivo estatal de empresas de consultoría, tecnologías de la información y estudios de mercado y de la opinión pública (2025-2027)",
    url: "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-7766",
    publisher: "Boletín Oficial del Estado (BOE)",
    accessed: "2026-12-03",
  },
  {
    title:
      "Actualización de tablas salariales 2026-2027 del XIX Convenio colectivo estatal de empresas de consultoría (Resolución de 13 de abril de 2026)",
    url: "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-9024",
    publisher: "Boletín Oficial del Estado (BOE)",
    accessed: "2026-12-03",
  },
  {
    title: "Job opportunities",
    url: "https://www.bsc.es/join-us/job-opportunities",
    publisher: "Barcelona Supercomputing Center (BSC-CNS)",
    accessed: "2026-12-04",
  },
  {
    title: "Asociación Spain AI",
    url: "https://www.spain-ai.com/",
    publisher: "Spain AI",
    accessed: "2026-12-04",
  },
  {
    title: "Programa de talento junior: Elige futuro",
    url: "https://www.capgemini.com/es-es/talento/carreras-profesionales/elige-futuro/",
    publisher: "Capgemini España",
    accessed: "2026-12-03",
  },
  {
    title: "Prácticas en Accenture",
    url: "https://www.accenture.com/es-es/careers/life-at-accenture/internships-careers",
    publisher: "Accenture España",
    accessed: "2026-12-03",
  },
  {
    title: "Glow Up: programa de prácticas",
    url: "https://www.deloitte.com/es/es/careers/programa-de-practicas-glow-up.html",
    publisher: "Deloitte España",
    accessed: "2026-12-03",
  },
  {
    title: "EY incorpora más de 550 nuevos profesionales en 15 oficinas de España (2023)",
    url: "https://www.ey.com/es_es/newsroom/2023/10/ey-incorpora-mas-550-nuevos-profesionales-15-oficinas-espana",
    publisher: "EY España",
    accessed: "2026-12-03",
  },
  {
    title: "Oficinas de KPMG en España",
    url: "https://www.kpmg.com/es/es/sobre-kpmg/oficinas.html",
    publisher: "KPMG España",
    accessed: "2026-12-03",
  },
  {
    title: "Jobs in Spain",
    url: "https://careers.bcg.com/global/en/locations/spain",
    publisher: "BCG",
    accessed: "2026-12-03",
  },
  {
    title: "BCG interview process",
    url: "https://careers.bcg.com/global/en/interview-process",
    publisher: "BCG",
    accessed: "2026-12-03",
  },
  {
    title: "Using AI in your application process",
    url: "https://careers.bcg.com/global/en/careers-in-ai/using-ai-application-process",
    publisher: "BCG",
    accessed: "2026-12-03",
  },
  {
    title: "Digital assessment (Sova / TestGorilla)",
    url: "https://www.bain.com/careers/hiring-process/digital-assessment/",
    publisher: "Bain & Company",
    accessed: "2026-12-03",
  },
  {
    title: "Interviewing and Case Interview",
    url: "https://www.bain.com/careers/interview-prep/case-interview/",
    publisher: "Bain & Company",
    accessed: "2026-12-03",
  },
];

/** Items that still need primary verification or domain-reviewer sign-off. */
export const todoVerify = [
  "sueldos: BOE XIX Convenio statutory minimum salary tables (2026-2027, BOE-A-2026-9024) are verified; independent Spanish market salary studies for data roles (with explicit year and methodology) remain open.",
  "empresas: official Spain data-hub career pages for Spanish banks, telcos, and digital product companies remain to be cached and verified.",
  "el-trabajo: the example week is illustrative (kind: experience); weekly hours and on-call prevalence in Spain lack an independent public survey.",
  "reviewer: assign a named Spanish data science practitioner to review all 10 chapters before enabling search indexing.",
] as const;
