import type { Source } from "@/components/ui/Sources";

/** Front matter for the cross-industry case interview preparation guide (AGENTS.md rule 8). */
export const meta = {
  reviewer: "el equipo fundador",
  reviewed_at: "2026-12-03",
  next_review: "2027-06-03",
} as const;

/** Numbered official sources: `<Cite n={1} />` points at `sources[0]`, and so on. */
export const sources: Source[] = [
  {
    title: "Our Hiring Process",
    url: "https://www.bain.com/careers/hiring-process/",
    publisher: "Bain & Company",
    accessed: "2026-12-03",
  },
  {
    title: "Digital assessment (Sova / TestGorilla)",
    url: "https://www.bain.com/careers/hiring-process/digital-assessment/",
    publisher: "Bain & Company",
    accessed: "2026-12-03",
  },
  {
    title: "Interview Process",
    url: "https://careers.bcg.com/global/en/interview-process",
    publisher: "BCG",
    accessed: "2026-12-03",
  },
  {
    title: "How to Use AI in Your Application Process",
    url: "https://careers.bcg.com/global/en/careers-in-ai/using-ai-application-process",
    publisher: "BCG",
    accessed: "2026-12-03",
  },
  {
    title: "International Mentorship Program: Spain",
    url: "https://www.oliverwyman.com/careers/recruiting-events/international-mentorship-program/spain.html",
    publisher: "Oliver Wyman",
    accessed: "2026-12-03",
  },
];
