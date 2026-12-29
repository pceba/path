import type { StaticImageData } from "next/image";
import type { IndustrySlug } from "../../../../content/catalog";
import bancaPhoto from "../../../../public/photos/banca-de-inversion.webp";
import bigLawPhoto from "../../../../public/photos/big-law.jpg";
import consultoriaPhoto from "../../../../public/photos/consultoria.webp";
import dataSciencePhoto from "../../../../public/photos/data-science.webp";
import aiPhoto from "../../../../public/photos/inteligencia-artificial.webp";
import emprendimientoPhoto from "../../../../public/photos/emprendimiento.webp";
import privateEquityPhoto from "../../../../public/photos/private-equity.webp";

export type IndustryPhoto = {
  src: StaticImageData;
  alt: string;
};

/**
 * What the home card adds to the catalogue line: one short extra sentence and the photo. The extra
 * line only says what the guide covers (or will cover), never a number or a date, so it needs no
 * citation. A guide without a photo yet shows its cover art in the card. Photo sources and licences are listed in docs/credits.md.
 */
export type IndustryNote = { extra: string; photo?: IndustryPhoto };

export const INDUSTRY_NOTES: Record<IndustrySlug, IndustryNote> = {
  consultoria: {
    extra: "Tipos de firma, proceso de selección y un caso práctico resuelto.",
    photo: {
      src: consultoriaPhoto,
      alt: "Un equipo trabaja con portátiles en una reunión en torno a una mesa.",
    },
  },
  "inteligencia-artificial": {
    extra: "Qué es, qué perfiles buscan las empresas y cómo se entra.",
    photo: {
      src: aiPhoto,
      alt: "Una red de cables negros tensados contra un cielo gris.",
    },
  },
  "data-science": {
    extra: "Qué es, qué perfiles buscan las empresas y cómo se entra.",
    photo: {
      src: dataSciencePhoto,
      alt: "Una ola de partículas azules sobre un fondo oscuro.",
    },
  },
  "private-equity": {
    extra: "Qué es, qué perfiles buscan los fondos y cómo se entra.",
    photo: {
      src: privateEquityPhoto,
      alt: "Varios periódicos de economía apilados, con la cabecera World Business a la vista.",
    },
  },
  "banca-de-inversion": {
    extra: "Bancos y boutiques que contratan, sueldos y proceso de selección.",
    photo: {
      src: bancaPhoto,
      alt: "Torres de oficinas de Canary Wharf, en Londres, vistas desde abajo.",
    },
  },
  "big-law": {
    extra: "Despachos que contratan, sueldos y proceso de selección.",
    photo: {
      src: bigLawPhoto,
      alt: "Lomos de libros de derecho antiguos en una estantería.",
    },
  },
  emprendimiento: {
    extra: "Startups propias, aceleradoras y primeros empleos en startups.",
    photo: {
      src: emprendimientoPhoto,
      alt: "Un equipo pequeño trabaja con portátiles y cuadernos en una mesa de madera.",
    },
  },
};
