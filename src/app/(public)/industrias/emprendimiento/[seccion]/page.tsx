import type { Metadata } from "next";
import type { SectionSlug } from "../../../../../../content/catalog";
import {
  generateIndustrySectionMetadata,
  generateIndustrySectionParams,
  renderIndustrySection,
} from "../../_lib/chapter-page";
import type { MdxModule } from "../../_lib/content";

const INDUSTRY = "emprendimiento" as const;

const CHAPTERS: Record<SectionSlug, () => Promise<MdxModule>> = {
  "como-funciona": () =>
    import("../../../../../../content/industrias/emprendimiento/como-funciona.mdx"),
  subsectores: () => import("../../../../../../content/industrias/emprendimiento/subsectores.mdx"),
  "el-trabajo": () => import("../../../../../../content/industrias/emprendimiento/el-trabajo.mdx"),
  perfiles: () => import("../../../../../../content/industrias/emprendimiento/perfiles.mdx"),
  empresas: () => import("../../../../../../content/industrias/emprendimiento/empresas.mdx"),
  sueldos: () => import("../../../../../../content/industrias/emprendimiento/sueldos.mdx"),
  proceso: () => import("../../../../../../content/industrias/emprendimiento/proceso.mdx"),
  ejercicio: () => import("../../../../../../content/industrias/emprendimiento/ejercicio.mdx"),
  recursos: () => import("../../../../../../content/industrias/emprendimiento/recursos.mdx"),
  personas: () => import("../../../../../../content/industrias/emprendimiento/personas.mdx"),
};

type Params = Promise<{ seccion: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return generateIndustrySectionParams(INDUSTRY);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return generateIndustrySectionMetadata(INDUSTRY, (await params).seccion);
}

export default async function EmprendimientoSection({ params }: { params: Params }) {
  return renderIndustrySection(INDUSTRY, (await params).seccion, (section) => CHAPTERS[section]());
}
