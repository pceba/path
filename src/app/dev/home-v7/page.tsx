import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Hero } from "@/components/home/Hero";
import { HomeBackdrop, TonalBand } from "@/components/home/HomeBackdrop";
import { IndustriesSection } from "@/components/home/industries/IndustriesSection";
import { RouteSection } from "@/components/home/RouteSection";
import { ToolsSection } from "@/components/home/tools/ToolsSection";
import { LogoWall } from "@/components/marketing/LogoWall";
import { Shell } from "@/components/ui";

export const metadata: Metadata = { title: "Inicio v7 (desarrollo)", robots: { index: false } };

/**
 * Preview of the home v7 sections in home order (hero, logos, route, industries, tools), for the
 * dev-only specs. Not served in production. `data-page-width="wide"` widens the header to the
 * hero's edge, as on the home.
 */
export default function DevHomeV7Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Shell>
      <div data-page-width="wide">
        <HomeBackdrop>
          <Hero />
        </HomeBackdrop>
        <LogoWall />
        <TonalBand>
          <RouteSection />
        </TonalBand>
        <IndustriesSection />
        <ToolsSection />
      </div>
    </Shell>
  );
}
