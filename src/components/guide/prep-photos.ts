import type { StaticImageData } from "next/image";
import type { PrepSlug } from "../../../content/catalog";
import assessment from "../../../public/photos/preparacion/assessment-centres.webp";
import caso from "../../../public/photos/preparacion/entrevistas-de-caso.webp";
import tecnicas from "../../../public/photos/preparacion/entrevistas-tecnicas.webp";
import fit from "../../../public/photos/preparacion/fit-y-comportamiento.webp";
import networking from "../../../public/photos/preparacion/networking.webp";
import modelizacion from "../../../public/photos/preparacion/pruebas-de-modelizacion.webp";

/** One photo per preparation guide, used in its header and its card. Credits: docs/credits.md. */
export const PREP_PHOTOS: Partial<Record<PrepSlug, StaticImageData>> = {
  "entrevistas-de-caso": caso,
  "entrevistas-tecnicas": tecnicas,
  "pruebas-de-modelizacion": modelizacion,
  "assessment-centres": assessment,
  "fit-y-comportamiento": fit,
  networking,
};
