import type { Metadata } from "next";
import { generatePrepGuideMetadata, renderPrepGuide } from "../_lib/guide-page";

const SLUG = "networking" as const;

export async function generateMetadata(): Promise<Metadata> {
  return generatePrepGuideMetadata(SLUG);
}

export default async function NetworkingGuidePage() {
  return renderPrepGuide(
    SLUG,
    () => import("../../../../../../content/preparacion/networking.mdx"),
  );
}
