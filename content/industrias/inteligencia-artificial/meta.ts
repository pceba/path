import type { Source } from "@/components/ui/Sources";

/** Front matter shared by every AI guide chapter (AGENTS.md rule 8). */
export const meta = {
  reviewer: "pendiente",
  reviewed_at: "2026-12-04",
  next_review: "2027-06-04",
} as const;

/** Numbered sources: `<Cite n={1} />` points at sources[0], and so on. */
export const sources: Source[] = [
  {
    title: "Agencia Española de Supervisión de la Inteligencia Artificial (AESIA)",
    url: "https://aesia.digital.gob.es/",
    publisher: "AESIA (Ministerio para la Transformación Digital y de la Función Pública)",
    accessed: "2026-12-04",
  },
  {
    title: "Job opportunities (AI Institute y BSC AI Factory)",
    url: "https://www.bsc.es/join-us/job-opportunities",
    publisher: "Barcelona Supercomputing Center (BSC-CNS)",
    accessed: "2026-12-04",
  },
  {
    title: "Spain AI: comunidad de inteligencia artificial en España",
    url: "https://www.spain-ai.com/",
    publisher: "Spain AI",
    accessed: "2026-12-04",
  },
  {
    title: "Datos sectoriales 2025 (La consultoría española en cifras)",
    url: "https://aecconsultoras.com/",
    publisher: "Asociación Española de Empresas de Consultoría (AEC)",
    accessed: "2026-12-04",
  },
  {
    title:
      "XIX Convenio colectivo estatal de empresas de consultoría, tecnologías de la información y estudios de mercado y de la opinión pública (2025-2027)",
    url: "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-7766",
    publisher: "Boletín Oficial del Estado (BOE)",
    accessed: "2026-12-04",
  },
  {
    title:
      "Actualización de tablas salariales 2026-2027 del XIX Convenio colectivo estatal de empresas de consultoría (Resolución de 13 de abril de 2026)",
    url: "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-9024",
    publisher: "Boletín Oficial del Estado (BOE)",
    accessed: "2026-12-04",
  },
  {
    title: "Cuatrecasas sella una alianza estratégica con Harvey para implantar la IA generativa",
    url: "https://www.cuatrecasas.com/es/spain/art/cuatrecasas-sella-una-alianza-estrategica-con-harvey-para-implantar-la-ia-generativa",
    publisher: "Cuatrecasas",
    accessed: "2026-12-04",
  },
  {
    title: "Jobs in Spain (BCG, BCG X y BCG Platinion)",
    url: "https://careers.bcg.com/global/en/locations/spain",
    publisher: "BCG",
    accessed: "2026-12-04",
  },
  {
    title: "Using AI in your application process",
    url: "https://careers.bcg.com/global/en/careers-in-ai/using-ai-application-process",
    publisher: "BCG",
    accessed: "2026-12-04",
  },
  {
    title: "Digital assessment (normas sobre uso de herramientas de IA)",
    url: "https://www.bain.com/careers/hiring-process/digital-assessment/",
    publisher: "Bain & Company",
    accessed: "2026-12-04",
  },
  {
    title: "Programa de talento junior: Elige futuro",
    url: "https://www.capgemini.com/es-es/talento/carreras-profesionales/elige-futuro/",
    publisher: "Capgemini España",
    accessed: "2026-12-04",
  },
  {
    title: "Prácticas en Accenture España",
    url: "https://www.accenture.com/es-es/careers/life-at-accenture/internships-careers",
    publisher: "Accenture España",
    accessed: "2026-12-04",
  },
  {
    title: "Glow Up: programa de prácticas (Advance Analytics y Technology Strategy)",
    url: "https://www.deloitte.com/es/es/careers/programa-de-practicas-glow-up.html",
    publisher: "Deloitte España",
    accessed: "2026-12-04",
  },
  {
    title: "EY incorpora más de 550 nuevos profesionales en 15 oficinas de España (2023)",
    url: "https://www.ey.com/es_es/newsroom/2023/10/ey-incorpora-mas-550-nuevos-profesionales-15-oficinas-espana",
    publisher: "EY España",
    accessed: "2026-12-04",
  },
];

/** Items that still need primary sources or named AI reviewer verification. */
export const todoVerify = [
  "sueldos: BOE XIX Convenio TIC statutory minimum tables (2026-2027, BOE-A-2026-9024) are verified; dated independent Spanish AI/ML market salary studies remain open.",
  "empresas: Spanish product companies, AI startups, and corporate AI labs need individual primary career-page caching before adding firm-specific intake figures or dates.",
  "el-trabajo: the example junior AI engineer week is illustrative (kind: experience); statutory annual hours, vacation days, and telework rules are verified in BOE-A-2025-7766.",
  "review: named Spain-based AI practitioner review required before promoting reviewer from pendiente.",
] as const;
