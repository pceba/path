import type { Metadata } from "next";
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

export default function CvPage() {
  const options = industryOptions(INDUSTRIES);
  return (
    <Page wide>
      <PageHeader
        trail={[
          { href: ROUTES.prep, label: "Preparación" },
          { href: ROUTES.cvBlock, label: "CV y carta" },
        ]}
        title="Revisar CV con IA"
        lead="Elige un sector y recibe comentarios concretos de tu CV, sección a sección: formación, experiencia, habilidades e idiomas, con tu propia clave de IA."
      />
      <CvReview industries={options} syncFromUrl />
    </Page>
  );
}
