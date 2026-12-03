/**
 * Path Semanal: issue archive and the 5-part Sunday evening format (docs/strategy/13-go-to-market.md §2).
 * ISSUES stays honestly empty until Issue #0 ships to beta testers in February 2027.
 */

export interface NewsletterIssue {
  number: number;
  slug: string;
  title: string;
  publishedAt: string;
  summary: string;
  highlights: readonly string[];
}

export interface WeeklySection {
  order: number;
  title: string;
  description: string;
}

export const WEEKLY_SECTIONS: readonly WeeklySection[] = [
  {
    order: 1,
    title: "Convocatorias que abren esta semana",
    description:
      "Ventanas de prácticas, programas de graduados e insight days que abren en los próximos días, con fecha límite y enlace oficial.",
  },
  {
    order: 2,
    title: "Eventos y sesiones cercanas",
    description:
      "Ferias, jornadas de puertas abiertas, hackathons y encuentros de clubes universitarios en España o en remoto.",
  },
  {
    order: 3,
    title: "Un capítulo de guía destacado",
    description:
      "Una lectura breve de las guías revisadas de Path para entender cómo funciona un sector o una fase del proceso.",
  },
  {
    order: 4,
    title: "Un dato con fuente",
    description:
      "Una cifra concreta sobre sueldos, plazos o perfiles de entrada, siempre acompañada de su estudio o fuente primaria.",
  },
  {
    order: 5,
    title: "Un consejo práctico",
    description:
      "Una recomendación directa para preparar el CV, las entrevistas de caso o las pruebas técnicas esa misma semana.",
  },
] as const;

export const ISSUES: readonly NewsletterIssue[] = [];
