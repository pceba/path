import type { Metadata } from "next";
import type { SectionSlug } from "../../../../../../content/catalog";
import {
  generateIndustrySectionMetadata,
  generateIndustrySectionParams,
  renderIndustrySection,
} from "../../_lib/chapter-page";
import type { MdxModule } from "../../_lib/content";

const INDUSTRY = "private-equity" as const;

const CHAPTERS: Record<SectionSlug, () => Promise<MdxModule>> = {
  "como-funciona": () =>
    import("../../../../../../content/industrias/private-equity/como-funciona.mdx"),
  subsectores: () => import("../../../../../../content/industrias/private-equity/subsectores.mdx"),
  "el-trabajo": () => import("../../../../../../content/industrias/private-equity/el-trabajo.mdx"),
  perfiles: () => import("../../../../../../content/industrias/private-equity/perfiles.mdx"),
  empresas: () => import("../../../../../../content/industrias/private-equity/empresas.mdx"),
  sueldos: () => import("../../../../../../content/industrias/private-equity/sueldos.mdx"),
  proceso: () => import("../../../../../../content/industrias/private-equity/proceso.mdx"),
  ejercicio: () => import("../../../../../../content/industrias/private-equity/ejercicio.mdx"),
  recursos: () => import("../../../../../../content/industrias/private-equity/recursos.mdx"),
  personas: () => import("../../../../../../content/industrias/private-equity/personas.mdx"),
};

type Params = Promise<{ seccion: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return generateIndustrySectionParams(INDUSTRY);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return generateIndustrySectionMetadata(INDUSTRY, (await params).seccion);
}

export default async function PrivateEquitySection({ params }: { params: Params }) {
  return renderIndustrySection(INDUSTRY, (await params).seccion, (section) => CHAPTERS[section]());
}
