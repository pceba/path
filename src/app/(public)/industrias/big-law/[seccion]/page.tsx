import type { Metadata } from "next";
import type { SectionSlug } from "../../../../../../content/catalog";
import {
  generateIndustrySectionMetadata,
  generateIndustrySectionParams,
  renderIndustrySection,
} from "../../_lib/chapter-page";
import type { MdxModule } from "../../_lib/content";

const INDUSTRY = "big-law" as const;

const CHAPTERS: Record<SectionSlug, () => Promise<MdxModule>> = {
  "como-funciona": () => import("../../../../../../content/industrias/big-law/como-funciona.mdx"),
  subsectores: () => import("../../../../../../content/industrias/big-law/subsectores.mdx"),
  "el-trabajo": () => import("../../../../../../content/industrias/big-law/el-trabajo.mdx"),
  perfiles: () => import("../../../../../../content/industrias/big-law/perfiles.mdx"),
  empresas: () => import("../../../../../../content/industrias/big-law/empresas.mdx"),
  sueldos: () => import("../../../../../../content/industrias/big-law/sueldos.mdx"),
  proceso: () => import("../../../../../../content/industrias/big-law/proceso.mdx"),
  ejercicio: () => import("../../../../../../content/industrias/big-law/ejercicio.mdx"),
  recursos: () => import("../../../../../../content/industrias/big-law/recursos.mdx"),
  personas: () => import("../../../../../../content/industrias/big-law/personas.mdx"),
};

type Params = Promise<{ seccion: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return generateIndustrySectionParams(INDUSTRY);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return generateIndustrySectionMetadata(INDUSTRY, (await params).seccion);
}

export default async function BigLawSection({ params }: { params: Params }) {
  return renderIndustrySection(INDUSTRY, (await params).seccion, (section) => CHAPTERS[section]());
}
