import type { IndustrySlug } from "../../../content/catalog";

/**
 * Side-by-side comparison data for `/industrias`.
 *
 * Rule: a value appears here only if the guide page in `source` already states it AND cites it
 * (AGENTS.md rule 8). Anything else is `null` with a reason, rendered as "—". Pay is by level from
 * a named study, never per firm. `data.test.ts` checks every source path exists.
 */

export const DIMENSIONS = [
  { id: "horario", label: "Horario típico" },
  { id: "entrada", label: "Vías de entrada" },
  { id: "perfil", label: "Perfil que buscan" },
  { id: "sueldo", label: "Sueldo de entrada" },
  { id: "ritmo", label: "Ritmo de carrera" },
  { id: "idiomas", label: "Idiomas" },
  { id: "ciudades", label: "Ciudades" },
] as const;

export type DimensionId = (typeof DIMENSIONS)[number]["id"];

/** A value the guide states and cites, or an honest gap. */
export type Cell =
  | {
      value: string;
      /** `<industry>/<page>`: the page under `content/industrias/` that states and cites it. */
      source: string;
    }
  | { value: null; reason: string };

const none = (reason: string): Cell => ({ value: null, reason });

export const COMPARE: Record<IndustrySlug, Record<DimensionId, Cell>> = {
  "banca-de-inversion": {
    horario: none("Sin encuesta de horas en España"),
    entrada: {
      value:
        "Prácticas de verano de 8 a 10 semanas, prácticas fuera de ciclo todo el año y programas de graduado de un año.",
      source: "banca-de-inversion/proceso",
    },
    perfil: {
      value:
        "Buen expediente, capacidad analítica y numérica, atención al detalle y organización (oferta de Rothschild & Co).",
      source: "banca-de-inversion/proceso",
    },
    sueldo: {
      value:
        "Analista, base anual: 45–50K € en M&A nacional y 50–65K € en M&A internacional, más bonus. Estimación de Michael Page 2026, no una oferta.",
      source: "banca-de-inversion/sueldos",
    },
    ritmo: {
      value: "Cuatro niveles: analista, asociado, VP y director. Sin fuente de años por nivel.",
      source: "banca-de-inversion/el-trabajo",
    },
    idiomas: {
      value: "Inglés y español (oferta de graduado de Rothschild & Co en Madrid).",
      source: "banca-de-inversion/proceso",
    },
    ciudades: {
      value: "Madrid: Santander CIB, Rothschild & Co y Goldman Sachs publican programas allí.",
      source: "banca-de-inversion/empresas",
    },
  },
  "big-law": {
    horario: none("Sin encuesta de horas en España"),
    entrada: {
      value:
        "Grado en Derecho, Máster de Acceso a la Abogacía, Examen de Estado y colegiación; prácticas de verano, de grado y del máster.",
      source: "big-law/proceso",
    },
    perfil: {
      value:
        "Estudiantes de Derecho en las prácticas de verano y de grado; cada despacho (Uría, Cuatrecasas, GA&P) publica a quién se dirige en su web.",
      source: "big-law/proceso",
    },
    sueldo: {
      value:
        "Media bruta anual en despachos de España, 2025: becario 18.276 €, júnior 46.026 €, asociado 71.026 €. Estudio de Signium y la UFV, no una cifra por firma.",
      source: "big-law/sueldos",
    },
    ritmo: {
      value:
        "Becario, júnior (1–3 años), asociado (4–6), asociado sénior (7–9) y dirección (10 o más). Sin fuente de cuánto se tarda en llegar a socio.",
      source: "big-law/el-trabajo",
    },
    idiomas: {
      value:
        "Uría hace una prueba de inglés de 80 minutos y una redacción en castellano; la entrevista puede ser en parte en inglés u otro idioma de tu CV.",
      source: "big-law/proceso",
    },
    ciudades: {
      value: "Madrid y Barcelona; Uría también en Bilbao y Valencia.",
      source: "big-law/empresas",
    },
  },
  consultoria: {
    horario: none("Depende del proyecto y de la firma; sin cifras citadas"),
    entrada: {
      value:
        "En las Big Four: prácticas, internships de verano y prácticas curriculares. Accenture y Capgemini tienen programas de entrada propios.",
      source: "consultoria/como-funciona",
    },
    perfil: {
      value:
        "Estrategia: expedientes con media superior a 8,5/10 (guía de carreras de IE). Big Four: recién graduados de muchas titulaciones.",
      source: "consultoria/como-funciona",
    },
    sueldo: none("Aún no publicamos rangos: solo con fuente citada y año"),
    ritmo: {
      value:
        "Analista o consultor júnior, consultor sénior y gerente, director y socio. En varias firmas de estrategia se espera subir de nivel en un plazo (up-or-out).",
      source: "consultoria/como-funciona",
    },
    idiomas: none("La guía aún no lo cita"),
    ciudades: {
      value: "McKinsey, BCG y Bain tienen oficina en Madrid; McKinsey y BCG también en Barcelona.",
      source: "consultoria/subsectores",
    },
  },
  "private-equity": {
    horario: none("Sin encuesta pública de horas en España"),
    entrada: {
      value:
        "Principalmente tras banca de inversión o M&A; programas directos europeos de analista (Warburg Pincus abre en agosto) y prácticas en gestoras locales.",
      source: "private-equity/proceso",
    },
    perfil: {
      value:
        "Curiosidad intelectual y trayectorias diversas (Warburg Pincus Europa); equipos reducidos (Nazca declara 43 profesionales para >1.000 M€).",
      source: "private-equity/perfiles",
    },
    sueldo: {
      value:
        "Estimación Michael Page 2026 (España): Analista 35-55K € + 10-40 % bonus; Asociado 55-75K € + 20-50 % (sin carry). Carried interest integrado al 50 % (Ley 28/2022).",
      source: "private-equity/sueldos",
    },
    ritmo: none("Sin fuente pública de años por nivel en España"),
    idiomas: none("La guía no cita un requisito oficial único de idiomas"),
    ciudades: {
      value:
        "Madrid y Barcelona concentran las gestoras verificadas (MCH, Nazca, Abac, Realza, Suma Capital, PAI Partners, Samaipata, Adara y Nauta).",
      source: "private-equity/empresas",
    },
  },
  "data-science": {
    horario: {
      value:
        "En el XIX Convenio estatal de consultoría y TI: máximo ordinario de 1.800 horas anuales y 23 días laborables de vacaciones (sin encuesta de horas reales).",
      source: "data-science/el-trabajo",
    },
    entrada: {
      value:
        "El 72 % de las contrataciones junior de la AEC son primer empleo. Programas de prácticas y graduados en consultoras tecnológicas (Capgemini Elige Futuro, Deloitte Glow up, Accenture) y centros como BSC-CNS.",
      source: "data-science/como-funciona",
    },
    perfil: {
      value:
        "Grado, máster, recién graduados y ciclos formativos superiores (Capgemini y Accenture); en EY predominan Economía, Ingeniería y Derecho.",
      source: "data-science/perfiles",
    },
    sueldo: {
      value:
        "Suelo legal XIX Convenio TIC 2026 (14 pagas): Área 3 desde 17.819 € (E2) a 30.904 € (A1); Área 4 desde 18.210 € a 31.021 €. Sin estudio de mercado verificado todavía.",
      source: "data-science/sueldos",
    },
    ritmo: none("Sin fuente pública de plazos de ascenso en España"),
    idiomas: none("La guía aún no cita un requisito oficial único de idiomas"),
    ciudades: {
      value:
        "Madrid y Barcelona concentran la mayoría de plazas (EY: 60 % Madrid, >24 % Barcelona; BCG en Madrid y Barcelona; KPMG One Tech Madrid; BSC-CNS en Barcelona).",
      source: "data-science/empresas",
    },
  },
  "inteligencia-artificial": {
    horario: {
      value:
        "En el XIX Convenio TIC: máximo ordinario de 1.800 horas anuales y 23 días laborables de vacaciones (sin encuesta de horas reales).",
      source: "inteligencia-artificial/el-trabajo",
    },
    entrada: {
      value:
        "Consultoras TI y estrategia (72 % primer empleo en junior según AEC; BCG X, Capgemini Elige Futuro, Accenture, Deloitte), centros públicos (BSC-CNS AI Institute) y convocatorias de la AESIA.",
      source: "inteligencia-artificial/empresas",
    },
    perfil: {
      value:
        "Grado, máster, recién graduados y FP superior en programas de consultoras TI; perfiles investigadores en centros como el BSC-CNS.",
      source: "inteligencia-artificial/perfiles",
    },
    sueldo: {
      value:
        "Suelo legal XIX Convenio TIC 2026 (14 pagas): Área 3 desde 17.819 € (E2) a 30.904 € (A1); Área 4 desde 18.210 € a 31.021 €. Sin estudio de mercado verificado todavía.",
      source: "inteligencia-artificial/sueldos",
    },
    ritmo: {
      value:
        "En el Área 3 del XIX Convenio TIC, tras tres años efectivos en nivel E2 el paso a E1 es automático. Sin encuesta de escaleras internas de mercado.",
      source: "inteligencia-artificial/sueldos",
    },
    idiomas: none("La guía aún no cita un requisito oficial único de idiomas"),
    ciudades: {
      value:
        "Madrid y Barcelona concentran las oficinas y centros citados (BSC-CNS en Barcelona; BCG en Madrid y Barcelona; EY 60 % Madrid y >24 % Barcelona).",
      source: "inteligencia-artificial/empresas",
    },
  },
  emprendimiento: {
    horario: none("Varía según fase del proyecto; sin encuesta única en España"),
    entrada: {
      value:
        "Constitución de SL desde 1 € por CIRCE/DUE (Ley 18/2022), certificación ENISA (Ley 28/2022), aceleradoras como Lanzadera o incorporación como primer empleado.",
      source: "emprendimiento/proceso",
    },
    perfil: {
      value:
        "Sin titulación habilitante; la Ley 28/2022 incluye también spin-offs universitarias (Ley 14/2011) y visado de teletrabajo internacional.",
      source: "emprendimiento/perfiles",
    },
    sueldo: {
      value:
        "Stock options exentas hasta 50.000 €/año en IRPF y pluriactividad bonificada al 100 % durante 3 años (Ley 28/2022); suelo TIC BOE 2026 desde 17.819 € en Área 3.",
      source: "emprendimiento/sueldos",
    },
    ritmo: none("Depende de tracción, ronda y crecimiento de cada empresa"),
    idiomas: none("La guía no cita un requisito oficial único de idiomas"),
    ciudades: {
      value:
        "Ecosistema distribuido en España: aceleradoras como Lanzadera (Valencia), fondos en Madrid y Barcelona (Samaipata, Adara, Nauta) y red nacional ONE/ENISA.",
      source: "emprendimiento/empresas",
    },
  },
};
