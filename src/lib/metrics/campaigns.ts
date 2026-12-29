/**
 * Curated short links (`/c/<slug>`) for clubs, events and outreach campaigns.
 * Destinations must stay internal Path paths so redirects can never become open redirects.
 */
export const CAMPAIGNS = {
  clubes: "/comunidad/asociaciones",
  consultoria: "/industrias/consultoria",
  empresas: "/para-empresas",
  empezar: "/empezar",
  encaje: "/encaje",
  practica: "/preparacion/practica-ia",
  semanal: "/semanal",
} as const satisfies Readonly<Record<string, `/${string}`>>;

export type CampaignSlug = keyof typeof CAMPAIGNS;

/** Returns the internal destination path for a known campaign slug, or `null`. */
export function campaignTarget(slug: string): string | null {
  if (!Object.hasOwn(CAMPAIGNS, slug)) return null;
  return CAMPAIGNS[slug as CampaignSlug];
}
