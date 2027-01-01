import type { Source } from "@/components/ui/Sources";

/** Front matter for the cross-industry technical interview preparation guide (AGENTS.md rule 8). */
export const meta = {
  reviewer: "el equipo fundador",
  reviewed_at: "2026-12-04",
  next_review: "2027-06-04",
} as const;

/** Numbered official sources: `<Cite n={1} />` points at `sources[0]`, and so on. */
export const sources: Source[] = [
  {
    title: "Interview Process",
    url: "https://careers.bcg.com/global/en/interview-process",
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
    title: "Prácticas en Accenture",
    url: "https://www.accenture.com/es-es/careers/life-at-accenture/internships-careers",
    publisher: "Accenture España",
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
    title: "Global Advisory - Spain - Madrid - Graduate 2027",
    url: "https://www.rothschildandco.com/en/careers/students-and-graduates/opportunities/global-advisory-spain-madrid-graduate-2027/",
    publisher: "Rothschild & Co",
    accessed: "2026-11-27",
  },
  {
    title: "CFA Society Spain",
    url: "https://www.cfasociety.org/spain/home",
    publisher: "CFA Society Spain",
    accessed: "2026-11-27",
  },
];
