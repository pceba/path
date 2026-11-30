import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IndustriesSection } from "@/components/home/industries/IndustriesSection";
import { ToolsSection } from "@/components/home/tools/ToolsSection";
import { LogoWall } from "@/components/marketing/LogoWall";
import { Page, Shell } from "@/components/ui";

export const metadata: Metadata = { title: "Inicio v7 (desarrollo)", robots: { index: false } };

/**
 * Preview of the v7 home sections before the orchestrator wires them into `(public)/page.tsx`.
 * A plain list of sections in home order: H1 (hero, route) and H2 (logos, industries, tools) each
 * add their own lines. Not served in production.
 */
export default function DevHomeV7Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <Shell>
      <Page wide>
        <div
          style={{ display: "grid", gap: "var(--space-section)", paddingBlock: "var(--space-8)" }}
        >
          {/* H1: hero */}
          {/* H2 */}
          <LogoWall />
          {/* H1: route */}
          {/* H2 */}
          <IndustriesSection />
          <ToolsSection />
        </div>
      </Page>
    </Shell>
  );
}
