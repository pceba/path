import { ImageResponse } from "next/og";
import { loadOgFonts, OG_SIZE, OgCard } from "@/components/ui/og-template";
import { SITE } from "@/lib/site";

export const alt = SITE.description;
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    <OgCard
      kicker="Guía abierta"
      title={SITE.description}
      siteName={SITE.name}
      art={{ tool: "search" }}
    />,
    { ...size, fonts: await loadOgFonts() },
  );
}
