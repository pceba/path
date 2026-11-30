import { ImageResponse } from "next/og";
import { OG_LIGHT_SIZE, OgLightCard } from "./og-light";
import { loadOgFonts } from "@/components/ui/og-template";
import { SITE } from "@/lib/site";
import { getIndustry, INDUSTRIES } from "../../../../../content/catalog";

export const alt = "Guía de una industria";
export const size = OG_LIGHT_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return INDUSTRIES.map((i) => ({ slug: i.slug }));
}

/** Light share card for an industry guide (and its sections): its cover art next to the title. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const industry = getIndustry((await params).slug);
  if (!industry) return new Response("Not found", { status: 404 });
  return new ImageResponse(
    <OgLightCard
      kicker="Guía por industria"
      title={industry.title}
      siteName={SITE.name}
      industry={industry.slug}
    />,
    { ...size, fonts: await loadOgFonts() },
  );
}
