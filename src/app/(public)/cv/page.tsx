import type { Metadata } from "next";
import { CvReview } from "@/components/cv-review/CvReview";
import { Page, PageHeader } from "@/components/ui";
import { industryOptions } from "@/lib/cv-review/industries";
import { INDUSTRIES } from "../../../../content/catalog";

export const metadata: Metadata = {
  title: "Revisa tu CV con IA",
  description:
    "Feedback de tu CV sección a sección para el sector que elijas, con tu propia clave de IA. Ves el texto exacto que se envía y puedes quitar tus datos personales antes.",
};

export default function CvPage() {
  return (
    <Page narrow>
      <PageHeader
        size="tool"
        eyebrow="Herramienta · BYOK"
        title="Revisa tu CV, sección a sección."
        lead="Elige un sector y recibe feedback concreto de formación, experiencia, habilidades e idiomas. Usas tu propia clave de IA: antes de enviar ves el texto exacto y puedes quitar tus datos personales."
      />
      <CvReview industries={industryOptions(INDUSTRIES)} />
    </Page>
  );
}
