import type { StaticImageData } from "next/image";
import type { IndustrySlug } from "../../../../content/catalog";
import bancaPhoto from "../../../../public/photos/banca-de-inversion.jpg";
import bigLawPhoto from "../../../../public/photos/big-law.jpg";
import consultoriaPhoto from "../../../../public/photos/consultoria.jpg";

export type IndustryPhoto = {
  src: StaticImageData;
  alt: string;
  /** Photographer and licence, also listed in docs/credits.md. */
  credit: string;
};

/**
 * Who hires and when, in plain words, for the home cards. Every line restates a sourced sentence
 * of the guide (the file is named next to each entry), so the citation lives there; change both
 * together. Industries still in preparation have no entry and keep their cover art.
 */
export type IndustryNote = { who: string; when: string; photo?: IndustryPhoto };

export const INDUSTRY_NOTES: Partial<Record<IndustrySlug, IndustryNote>> = {
  // content/industrias/consultoria/firms.ts, estrategia.mdx, proceso.mdx
  consultoria: {
    who: "Firmas de estrategia (McKinsey, BCG, Bain, Oliver Wyman), las Big Four y consultoras tecnológicas como Accenture o Capgemini.",
    when: "Cada firma abre sus prácticas y programas en su propia fecha, de verano o durante el curso. La guía enlaza las de cada una.",
    photo: {
      src: consultoriaPhoto,
      alt: "Un equipo trabaja con portátiles alrededor de una mesa larga en una oficina.",
      credit: "Foto de Redd Francisco en Unsplash",
    },
  },
  // content/industrias/banca-de-inversion/empresas.mdx, proceso.mdx
  "banca-de-inversion": {
    who: "Bancos españoles como Santander CIB y BBVA CIB, boutiques como Alantra o Rothschild & Co, las Big Four y bancos internacionales en Madrid.",
    when: "Se contrata casi todo el año. Santander CIB abre sus convocatorias en agosto y septiembre.",
    photo: {
      src: bancaPhoto,
      alt: "Torres de oficinas del distrito financiero de AZCA, en Madrid, al atardecer.",
      credit: "Foto de JavyGo en Unsplash",
    },
  },
  // content/industrias/big-law/empresas.mdx, proceso.mdx
  "big-law": {
    who: "Despachos españoles como Uría Menéndez, Cuatrecasas o Garrigues, y despachos internacionales con oficina en Madrid.",
    when: "Uría y Freshfields aceptan solicitudes todo el año. A&O Shearman abre su programa de verano de febrero a abril.",
    photo: {
      src: bigLawPhoto,
      alt: "Lomos de libros de derecho antiguos en una estantería.",
      credit: "Foto de Antony Hyson Seltran en Unsplash",
    },
  },
};
