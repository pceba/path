import type { Source } from "@/components/ui/Sources";

/** Front matter for the cross-industry financial modeling test guide (AGENTS.md rule 8). */
export const meta = {
  reviewer: "el equipo fundador",
  reviewed_at: "2026-12-04",
  next_review: "2027-06-04",
} as const;

/** Numbered official sources: `<Cite n={1} />` points at `sources[0]`, and so on. */
export const sources: Source[] = [
  {
    title: "Global Advisory - Spain - Madrid - Graduate 2027",
    url: "https://www.rothschildandco.com/en/careers/students-and-graduates/opportunities/global-advisory-spain-madrid-graduate-2027/",
    publisher: "Rothschild & Co",
    accessed: "2026-11-27",
  },
  {
    title: "Students & Graduates",
    url: "https://www.alantra.com/careers/students-graduates/",
    publisher: "Alantra",
    accessed: "2026-11-27",
  },
  {
    title: "Transactions and Corporate Finance EY-Parthenon",
    url: "https://www.ey.com/es_es/services/strategy-transactions",
    publisher: "EY España",
    accessed: "2026-11-27",
  },
  {
    title: "Graduates & early careers",
    url: "https://www.santandercib.com/about-us/careers/graduates-young-talent",
    publisher: "Santander Corporate & Investment Banking",
    accessed: "2026-11-27",
  },
  {
    title: "CFA Society Spain",
    url: "https://www.cfasociety.org/spain/home",
    publisher: "CFA Society Spain",
    accessed: "2026-11-27",
  },
  {
    title: "CFA Institute Research Challenge (España)",
    url: "https://community.cfainstitute.org/spain/society-events/research-challenge",
    publisher: "CFA Society Spain",
    accessed: "2026-12-01",
  },
];
