import type { Metadata } from "next";
import type { SectionSlug } from "../../../../../../content/catalog";
import {
  generateIndustrySectionMetadata,
  generateIndustrySectionParams,
  renderIndustrySection,
} from "../../_lib/chapter-page";
import type { MdxModule } from "../../_lib/content";

const INDUSTRY = "data-science" as const;

const CHAPTERS: Record<SectionSlug, () => Promise<MdxModule>> = {
  "como-funciona": () =>
    import("../../../../../../content/industrias/data-science/como-funciona.mdx"),
  subsectores: () => import("../../../../../../content/industrias/data-science/subsectores.mdx"),
  "el-trabajo": () => import("../../../../../../content/industrias/data-science/el-trabajo.mdx"),
  perfiles: () => import("../../../../../../content/industrias/data-science/perfiles.mdx"),
  empresas: () => import("../../../../../../content/industrias/data-science/empresas.mdx"),
  sueldos: () => import("../../../../../../content/industrias/data-science/sueldos.mdx"),
  proceso: () => import("../../../../../../content/industrias/data-science/proceso.mdx"),
  ejercicio: () => import("../../../../../../content/industrias/data-science/ejercicio.mdx"),
  recursos: () => import("../../../../../../content/industrias/data-science/recursos.mdx"),
  personas: () => import("../../../../../../content/industrias/data-science/personas.mdx"),
};

type Params = Promise<{ seccion: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return generateIndustrySectionParams(INDUSTRY);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return generateIndustrySectionMetadata(INDUSTRY, (await params).seccion);
}

export default async function DataScienceSection({ params }: { params: Params }) {
  return renderIndustrySection(INDUSTRY, (await params).seccion, (section) => CHAPTERS[section]());
}
