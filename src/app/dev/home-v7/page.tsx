import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Hero } from "@/components/home/Hero";
import { HomeBackdrop, TonalBand } from "@/components/home/HomeBackdrop";
import { RouteSection } from "@/components/home/RouteSection";
import { Shell } from "@/components/ui";

export const metadata: Metadata = { title: "Inicio v7 (desarrollo)", robots: { index: false } };

/**
 * Preview of the home v7 sections before the orchestrator wires them into `/`. H1 owns the
 * hero, the background and the route; H2 adds its sections below the marked line. Not served in
 * production. `data-page-width="wide"` widens the header to the hero's edge, as the home will.
 */
export default function DevHomeV7Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Shell>
      <div data-page-width="wide">
        <HomeBackdrop>
          <Hero />
        </HomeBackdrop>
        <TonalBand>
          <RouteSection />
        </TonalBand>
        {/* H2: logos, industries and tools go below this line. */}
      </div>
    </Shell>
  );
}
