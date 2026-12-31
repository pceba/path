import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import { CvReview } from "@/components/cv-review/CvReview";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/components/ui/site-data";
import { industryOptions } from "@/lib/cv-review/industries";
import { INDUSTRIES } from "../../../../../../content/catalog";

export const metadata: Metadata = {
  title: "Revisar CV con IA",
  description:
    "Valoración de tu CV sección a sección para el sector que elijas, con tu propia clave de IA. Ves el texto exacto que se envía y puedes quitar tus datos personales antes.",
};

type Search = Promise<{ industria?: string | string[] }>;

/** `?industria=<slug>` pre-selects the target sector; unknown values fall back to the default. */
function industryFrom(value: string | string[] | undefined): string | undefined {
  const slug = Array.isArray(value) ? value[0] : value;
  return INDUSTRIES.find((i) => i.slug === slug)?.slug;
}

export default async function CvPage({ searchParams }: { searchParams: Search }) {
  const { industria } = await searchParams;
  const options = industryOptions(INDUSTRIES);
  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="cv" />}
        trail={[
          { href: ROUTES.prep, label: "Preparación" },
          { href: ROUTES.cvBlock, label: "CV y carta" },
        ]}
        title="Revisar CV con IA"
        lead="Elige un sector y recibe comentarios concretos de tu CV, sección a sección: formación, experiencia, habilidades e idiomas. Usas tu propia clave de IA: antes de enviar ves el texto exacto y puedes quitar tus datos personales."
      />
      <CvReview industries={options} initialIndustry={industryFrom(industria)} />
    </Page>
  );
}
