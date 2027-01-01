import type { Metadata } from "next";
import type { SectionSlug } from "../../../../../../content/catalog";
import {
  generateIndustrySectionMetadata,
  generateIndustrySectionParams,
  renderIndustrySection,
} from "../../_lib/chapter-page";
import type { MdxModule } from "../../_lib/content";

const INDUSTRY = "consultoria" as const;

const CHAPTERS: Record<SectionSlug, () => Promise<MdxModule>> = {
  "como-funciona": () =>
    import("../../../../../../content/industrias/consultoria/como-funciona.mdx"),
  subsectores: () => import("../../../../../../content/industrias/consultoria/subsectores.mdx"),
  "el-trabajo": () => import("../../../../../../content/industrias/consultoria/el-trabajo.mdx"),
  perfiles: () => import("../../../../../../content/industrias/consultoria/perfiles.mdx"),
  empresas: () => import("../../../../../../content/industrias/consultoria/empresas.mdx"),
  sueldos: () => import("../../../../../../content/industrias/consultoria/sueldos.mdx"),
  proceso: () => import("../../../../../../content/industrias/consultoria/proceso.mdx"),
  ejercicio: () => import("../../../../../../content/industrias/consultoria/ejercicio.mdx"),
  recursos: () => import("../../../../../../content/industrias/consultoria/recursos.mdx"),
  personas: () => import("../../../../../../content/industrias/consultoria/personas.mdx"),
};

type Params = Promise<{ seccion: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return generateIndustrySectionParams(INDUSTRY);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return generateIndustrySectionMetadata(INDUSTRY, (await params).seccion);
}

export default async function ConsultoriaSection({ params }: { params: Params }) {
  return renderIndustrySection(INDUSTRY, (await params).seccion, (section) => CHAPTERS[section]());
}
