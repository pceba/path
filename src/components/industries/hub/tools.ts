import { ROUTES } from "@/components/ui/site-data";
import type { Industry } from "../../../../content/catalog";

export type HubTool = { href: string; label: string; text: string };
export type HubToolGroup = { id: string; title: string; tools: HubTool[] };

/** `href` with the industry filter (`?industria=<slug>`) the shared tools read. */
export function withIndustry(href: string, value: string): string {
  return `${href}?${new URLSearchParams({ industria: value })}`;
}

/**
 * The shared tools, filtered for one industry: the third band of the hub (docs/design/
 * product-map-neon.md §3). Names are the naming table's (§6).
 *
 * Every link carries `?industria=<slug>` except Ofertas, which filters by the engine's own
 * industry name (`consulting`, `investment-banking`, ...) and ignores the site slug today.
 * Targets that do not read the parameter yet simply open unfiltered: they are listed in
 * `docs/handover/nav1_h.md`.
 */
export function hubTools(industry: Industry): HubToolGroup[] {
  const slug = industry.slug;
  const name = industry.short ?? industry.title;
  return [
    {
      id: "oportunidades",
      title: "Oportunidades",
      tools: [
        {
          href: withIndustry(ROUTES.fit, slug),
          label: "Encaje",
          text: `Tu CV frente a las ofertas de ${name}, en tu navegador.`,
        },
        {
          // An industry the engine has no rules for yet (no `rust`) opens the unfiltered list.
          href: industry.rust ? withIndustry(ROUTES.offers, industry.rust) : ROUTES.offers,
          label: "Ofertas",
          text: industry.rust
            ? `Prácticas y puestos junior de ${name}, con enlace al anuncio.`
            : "Prácticas y puestos junior, con enlace al anuncio.",
        },
        {
          href: withIndustry(ROUTES.events, slug),
          label: "Eventos",
          text: `Ferias, open days y hackathons de ${name}.`,
        },
        {
          href: withIndustry(ROUTES.calendar, slug),
          label: "Calendario",
          text: `Cuándo abre cada programa de ${name}.`,
        },
      ],
    },
    {
      id: "preparacion",
      title: "Preparación",
      tools: [
        {
          href: withIndustry(ROUTES.cvBlock, slug),
          label: "CV y carta",
          text: `Guía y plantillas para un CV de ${name}.`,
        },
        {
          href: withIndustry(ROUTES.questionBank, slug),
          label: "Banco de preguntas",
          text: `Preguntas tipo de ${name} y rúbrica imprimible.`,
        },
        {
          href: withIndustry(ROUTES.practiceAi, slug),
          label: "Práctica con IA",
          text: `Entrevistas simuladas de ${name} con tu propia clave.`,
        },
      ],
    },
    {
      id: "comunidad",
      title: "Comunidad",
      tools: [
        {
          href: withIndustry(ROUTES.communityQuestions, slug),
          label: "Preguntas y respuestas",
          text: `Dudas de otros estudiantes sobre ${name}.`,
        },
        {
          href: withIndustry(ROUTES.peerPractice, slug),
          label: "Práctica en pareja",
          text: "Simula entrevistas con otra persona. Solo mayores de 18.",
        },
        {
          href: withIndustry(ROUTES.associations, slug),
          label: "Asociaciones",
          text: `Clubes y comunidades relacionados con ${name}.`,
        },
      ],
    },
  ];
}
