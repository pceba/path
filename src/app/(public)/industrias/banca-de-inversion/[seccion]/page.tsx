import type { Metadata } from "next";
import type { SectionSlug } from "../../../../../../content/catalog";
import {
  generateIndustrySectionMetadata,
  generateIndustrySectionParams,
  renderIndustrySection,
} from "../../_lib/chapter-page";
import type { MdxModule } from "../../_lib/content";

const INDUSTRY = "banca-de-inversion" as const;

const CHAPTERS: Record<SectionSlug, () => Promise<MdxModule>> = {
  "como-funciona": () =>
    import("../../../../../../content/industrias/banca-de-inversion/como-funciona.mdx"),
  subsectores: () =>
    import("../../../../../../content/industrias/banca-de-inversion/subsectores.mdx"),
  "el-trabajo": () =>
    import("../../../../../../content/industrias/banca-de-inversion/el-trabajo.mdx"),
  perfiles: () => import("../../../../../../content/industrias/banca-de-inversion/perfiles.mdx"),
  empresas: () => import("../../../../../../content/industrias/banca-de-inversion/empresas.mdx"),
  sueldos: () => import("../../../../../../content/industrias/banca-de-inversion/sueldos.mdx"),
  proceso: () => import("../../../../../../content/industrias/banca-de-inversion/proceso.mdx"),
  ejercicio: () => import("../../../../../../content/industrias/banca-de-inversion/ejercicio.mdx"),
  recursos: () => import("../../../../../../content/industrias/banca-de-inversion/recursos.mdx"),
  personas: () => import("../../../../../../content/industrias/banca-de-inversion/personas.mdx"),
};

type Params = Promise<{ seccion: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return generateIndustrySectionParams(INDUSTRY);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return generateIndustrySectionMetadata(INDUSTRY, (await params).seccion);
}

export default async function BancaDeInversionSection({ params }: { params: Params }) {
  return renderIndustrySection(INDUSTRY, (await params).seccion, (section) => CHAPTERS[section]());
}
