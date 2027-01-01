import type { Source } from "@/components/ui/Sources";

/** Front matter for the cross-industry networking preparation guide (AGENTS.md rule 8). */
export const meta = {
  reviewer: "el equipo fundador",
  reviewed_at: "2026-12-04",
  next_review: "2027-06-04",
} as const;

/** Numbered official sources: `<Cite n={1} />` points at `sources[0]`, and so on. */
export const sources: Source[] = [
  {
    title: "Estudiantes (eventos en campus y sesiones virtuales)",
    url: "https://bain.com/es-cl/careers/work-with-us/students/",
    publisher: "Bain & Company",
    accessed: "2026-12-03",
  },
  {
    title: "Programa de talento junior: Elige futuro",
    url: "https://www.capgemini.com/es-es/talento/carreras-profesionales/elige-futuro/",
    publisher: "Capgemini España",
    accessed: "2026-12-03",
  },
  {
    title: "International Mentorship Program: Spain",
    url: "https://www.oliverwyman.com/careers/recruiting-events/international-mentorship-program/spain.html",
    publisher: "Oliver Wyman",
    accessed: "2026-12-03",
  },
  {
    title: "Jobs in Spain",
    url: "https://careers.bcg.com/global/en/locations/spain",
    publisher: "BCG",
    accessed: "2026-12-03",
  },
  {
    title: "BCG Women's Boot Camp Spain (VIII edición)",
    url: "https://www.bcg.com/press/17april2026-impulsa-la-viii-edicion-del-bcg-womens-boot-camp-spain-para-acercar-la-consultoria-estrategica-al-talento-femenino",
    publisher: "BCG",
    accessed: "2026-12-03",
  },
];
