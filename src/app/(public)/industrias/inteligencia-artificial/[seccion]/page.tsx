import type { Metadata } from "next";
import type { SectionSlug } from "../../../../../../content/catalog";
import {
  generateIndustrySectionMetadata,
  generateIndustrySectionParams,
  renderIndustrySection,
} from "../../_lib/chapter-page";
import type { MdxModule } from "../../_lib/content";

const INDUSTRY = "inteligencia-artificial" as const;

const CHAPTERS: Record<SectionSlug, () => Promise<MdxModule>> = {
  "como-funciona": () =>
    import("../../../../../../content/industrias/inteligencia-artificial/como-funciona.mdx"),
  subsectores: () =>
    import("../../../../../../content/industrias/inteligencia-artificial/subsectores.mdx"),
  "el-trabajo": () =>
    import("../../../../../../content/industrias/inteligencia-artificial/el-trabajo.mdx"),
  perfiles: () =>
    import("../../../../../../content/industrias/inteligencia-artificial/perfiles.mdx"),
  empresas: () =>
    import("../../../../../../content/industrias/inteligencia-artificial/empresas.mdx"),
  sueldos: () => import("../../../../../../content/industrias/inteligencia-artificial/sueldos.mdx"),
  proceso: () => import("../../../../../../content/industrias/inteligencia-artificial/proceso.mdx"),
  ejercicio: () =>
    import("../../../../../../content/industrias/inteligencia-artificial/ejercicio.mdx"),
  recursos: () =>
    import("../../../../../../content/industrias/inteligencia-artificial/recursos.mdx"),
  personas: () =>
    import("../../../../../../content/industrias/inteligencia-artificial/personas.mdx"),
};

type Params = Promise<{ seccion: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return generateIndustrySectionParams(INDUSTRY);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return generateIndustrySectionMetadata(INDUSTRY, (await params).seccion);
}

export default async function InteligenciaArtificialSection({ params }: { params: Params }) {
  return renderIndustrySection(INDUSTRY, (await params).seccion, (section) => CHAPTERS[section]());
}
