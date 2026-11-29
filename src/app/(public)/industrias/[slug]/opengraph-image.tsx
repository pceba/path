import { ImageResponse } from "next/og";
import { OG_SIZE, OgCard } from "@/components/ui/og-template";
import { SITE } from "@/lib/site";
import { getIndustry, INDUSTRIES } from "../../../../../content/catalog";

export const alt = "Guía de una industria";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return INDUSTRIES.map((i) => ({ slug: i.slug }));
}

/** Share card for an industry guide (and its sections): its cover art next to the title. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const industry = getIndustry((await params).slug);
  if (!industry) return new Response("Not found", { status: 404 });
  return new ImageResponse(
    <OgCard
      kicker="Guía por industria"
      title={industry.title}
      siteName={SITE.name}
      art={{ industry: industry.slug }}
    />,
    size,
  );
}
