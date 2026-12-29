import type { StaticImageData } from "next/image";
import type { SectionSlug } from "../../../content/catalog";
import comoFunciona from "../../../public/photos/capitulos/como-funciona.webp";
import ejercicio from "../../../public/photos/capitulos/ejercicio.webp";
import elTrabajo from "../../../public/photos/capitulos/el-trabajo.webp";
import empresas from "../../../public/photos/capitulos/empresas.webp";
import perfiles from "../../../public/photos/capitulos/perfiles.webp";
import personas from "../../../public/photos/capitulos/personas.webp";
import proceso from "../../../public/photos/capitulos/proceso.webp";
import recursos from "../../../public/photos/capitulos/recursos.webp";
import subsectores from "../../../public/photos/capitulos/subsectores.webp";
import sueldos from "../../../public/photos/capitulos/sueldos.webp";

/**
 * One photo per kind of chapter, the same in every industry: the reader learns to recognise the
 * chapter by it. All CC0 or public domain, credited in docs/credits.md. A chapter without a photo of its own uses
 * the industry's.
 */
export const CHAPTER_PHOTOS: Partial<Record<SectionSlug, StaticImageData>> = {
  "como-funciona": comoFunciona,
  subsectores,
  "el-trabajo": elTrabajo,
  perfiles,
  empresas,
  sueldos,
  proceso,
  ejercicio,
  recursos,
  personas,
};
