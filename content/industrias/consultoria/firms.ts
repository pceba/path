export type FirmType = "Estrategia" | "Big Four" | "Tecnología";

export type Firm = {
  name: string;
  type: FirmType;
  /** Offices in Madrid / Barcelona. `null` = not confirmed by an official or reputable source. */
  madrid: boolean | null;
  barcelona: boolean | null;
  /** Only what a cited source says, or a pointer to the official page. */
  entry: string;
  careersUrl: string;
  /** 1-based indexes into `sources` that back the offices/entry columns. */
  cite: number[];
};

export const firms: Firm[] = [
  {
    name: "McKinsey & Company",
    type: "Estrategia",
    madrid: true,
    barcelona: true,
    entry: "Business Analyst Intern (Tech & AI).",
    careersUrl: "https://www.mckinsey.com/careers",
    cite: [1, 17],
  },
  {
    name: "Boston Consulting Group (BCG)",
    type: "Estrategia",
    madrid: true,
    barcelona: true,
    entry:
      "Prácticas de 2 a 3 meses (solicitud abierta todo el año, último curso de grado o máster), puesto Associate y BCG Women's Boot Camp Spain.",
    careersUrl: "https://careers.bcg.com/spain",
    cite: [1, 2, 22],
  },
  {
    name: "Bain & Company",
    type: "Estrategia",
    madrid: true,
    barcelona: null,
    entry:
      "Oficina en Madrid (desde 1994); prácticas para grado y posgrado de unos días a un verano completo y eventos en campus.",
    careersUrl: "https://www.bain.com/es/careers/",
    cite: [5, 8],
  },
  {
    name: "Oliver Wyman",
    type: "Estrategia",
    madrid: true,
    barcelona: true,
    entry:
      "Oficinas en Madrid y Barcelona; International Mentorship Program en Madrid (3 a 4 meses, penúltimo y último curso de grado o máster, foco STEM).",
    careersUrl: "https://www.oliverwyman.com/careers.html",
    cite: [13, 14, 15],
  },
  {
    name: "KPMG España",
    type: "Big Four",
    madrid: true,
    barcelona: true,
    entry:
      "20 oficinas en España (incluye el hub One Tech Madrid); prácticas de verano y últimos cursos, plazas STEM y programa Sin Límites.",
    careersUrl: "https://www.kpmg.com/es/es/carreras.html",
    cite: [3, 9],
  },
  {
    name: "Deloitte España",
    type: "Big Four",
    madrid: null,
    barcelona: null,
    entry:
      "Programa de prácticas Glow up con seguimiento de tutor y formación en Deloitte University EMEA.",
    careersUrl: "https://www.deloitte.com/es/es/careers.html",
    cite: [10],
  },
  {
    name: "EY España",
    type: "Big Four",
    madrid: true,
    barcelona: true,
    entry:
      "15 oficinas en España (más de 5.600 profesionales en 2023); incorporación de perfiles junior a través del programa Onboarding EY.",
    careersUrl: "https://www.ey.com/es_es/careers",
    cite: [11],
  },
  {
    name: "PwC España",
    type: "Big Four",
    madrid: true,
    barcelona: null,
    entry: "PwC Excellence: programa de talento universitario (bases de la edición de 2022).",
    careersUrl: "https://www.pwc.es",
    cite: [16],
  },
  {
    name: "Accenture",
    type: "Tecnología",
    madrid: null,
    barcelona: null,
    entry:
      "Programas de incorporación temprana para estudiantes y titulados universitarios o de ciclo superior de FP, con formación y certificaciones técnicas.",
    careersUrl: "https://www.accenture.com/es-es/careers",
    cite: [12],
  },
  {
    name: "Capgemini",
    type: "Tecnología",
    madrid: null,
    barcelona: null,
    entry:
      "Programa de talento junior «Elige futuro» (grado, máster, FP y recién graduados), con prácticas telemáticas y colaboración con más de 100 centros de estudio en España.",
    careersUrl: "https://www.capgemini.com/es-es/talento/carreras-profesionales/elige-futuro/",
    cite: [7],
  },
];
