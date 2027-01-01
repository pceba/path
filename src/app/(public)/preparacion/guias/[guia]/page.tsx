import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PREP_GUIDES } from "../../../../../../content/catalog";
import type { ContentPrepSlug, PrepMdxModule } from "../_lib/content";
import { generatePrepGuideMetadata, renderPrepGuide } from "../_lib/guide-page";

type StandardPrepSlug = Exclude<ContentPrepSlug, "networking">;

const GUIDES: Record<StandardPrepSlug, () => Promise<PrepMdxModule>> = {
  "entrevistas-de-caso": () =>
    import("../../../../../../content/preparacion/entrevistas-de-caso.mdx"),
  "entrevistas-tecnicas": () =>
    import("../../../../../../content/preparacion/entrevistas-tecnicas.mdx"),
  "pruebas-de-modelizacion": () =>
    import("../../../../../../content/preparacion/pruebas-de-modelizacion.mdx"),
  "assessment-centres": () =>
    import("../../../../../../content/preparacion/assessment-centres.mdx"),
  "fit-y-comportamiento": () =>
    import("../../../../../../content/preparacion/fit-y-comportamiento.mdx"),
};

type Params = Promise<{ guia: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  // `cv-y-carta` is the CV block at /preparacion/cv; `networking` has its own static route.
  return PREP_GUIDES.filter((g) => g.slug !== "cv-y-carta" && g.slug !== "networking").map((g) => ({
    guia: g.slug,
  }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return generatePrepGuideMetadata((await params).guia);
}

export default async function PreparationGuide({ params }: { params: Params }) {
  const { guia } = await params;
  if (guia === "networking") notFound();
  const loadContent = Object.hasOwn(GUIDES, guia) ? GUIDES[guia as StandardPrepSlug] : undefined;
  return renderPrepGuide(guia, loadContent);
}
