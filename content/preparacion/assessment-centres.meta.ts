import type { Source } from "@/components/ui/Sources";

/** Front matter for the cross-industry assessment centres preparation guide (AGENTS.md rule 8). */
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
    title: "Interviewing and Case Interview",
    url: "https://www.bain.com/careers/interview-prep/case-interview/",
    publisher: "Bain & Company",
    accessed: "2026-12-03",
  },
  {
    title: "Proceso de selección",
    url: "https://www.uria.com/es/talento/proceso",
    publisher: "Uría Menéndez",
    accessed: "2026-11-27",
  },
  {
    title: "Programas de prácticas",
    url: "https://www.cuatrecasas.com/es/spain/unete/programas-de-practicas",
    publisher: "Cuatrecasas",
    accessed: "2026-11-27",
  },
  {
    title: "International Mentorship Program: Spain",
    url: "https://www.oliverwyman.com/careers/recruiting-events/international-mentorship-program/spain.html",
    publisher: "Oliver Wyman",
    accessed: "2026-12-03",
  },
];
