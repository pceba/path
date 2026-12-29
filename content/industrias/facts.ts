import type { IconName } from "@/components/icons";
import type { IndustrySlug, SectionSlug } from "../catalog";

/**
 * The three or four figures to know first, shown at the top of a chapter. Not new claims: every
 * number is already in the chapter's text with the same source, and
 * `src/components/guide/guide-facts.test.ts` fails if it is not. A chapter without three solid
 * figures has no entry and shows none.
 */
export type GuideFact = {
  label: string;
  /** Short: it is set large. */
  value: string;
  note?: string;
  /** Source number in the industry's `meta.ts`. */
  cite: number;
  icon: IconName;
};

type ChapterKey = `${IndustrySlug}/${SectionSlug}`;

const FACTS: Partial<Record<ChapterKey, readonly GuideFact[]>> = {
  "consultoria/como-funciona": [
    {
      label: "Facturación en 2025",
      value: "23.635 M€",
      note: "Creció un 7,5 %",
      cite: 23,
      icon: "chart",
    },
    { label: "Empleo", value: "298.000", note: "Profesionales en España", cite: 23, icon: "users" },
    {
      label: "Primer empleo",
      value: "72 %",
      note: "De las incorporaciones júniores",
      cite: 23,
      icon: "success",
    },
    { label: "Innovación", value: "6,1 %", note: "De los ingresos", cite: 23, icon: "spark" },
  ],
  "consultoria/subsectores": [
    {
      label: "Sector TI",
      value: "67 %",
      note: "Lo representan las firmas de la AEC",
      cite: 23,
      icon: "chart",
    },
    {
      label: "Nota en estrategia",
      value: "8,5/10",
      note: "Expedientes que cita la guía de IE",
      cite: 4,
      icon: "study",
    },
    {
      label: "EY en 2023",
      value: "556",
      note: "Contrataciones júniores en España",
      cite: 11,
      icon: "users",
    },
  ],
  "consultoria/el-trabajo": [
    {
      label: "Jornada máxima",
      value: "1.800 h",
      note: "Al año, por convenio",
      cite: 27,
      icon: "clock",
    },
    {
      label: "Vacaciones",
      value: "23 días",
      note: "Laborables al año",
      cite: 27,
      icon: "calendar",
    },
    {
      label: "Período de prueba",
      value: "6 meses",
      note: "Como máximo, en los grupos A a D",
      cite: 27,
      icon: "flag",
    },
    {
      label: "Teletrabajo al 100 %",
      value: "18,21 €",
      note: "Compensación mínima al mes en 2026",
      cite: 27,
      icon: "euro",
    },
  ],
  "consultoria/empresas": [
    { label: "BCG", value: "+600", note: "Empleados en España", cite: 22, icon: "users" },
    { label: "KPMG", value: "20", note: "Oficinas en España", cite: 9, icon: "building" },
    { label: "EY", value: "15", note: "Oficinas en España", cite: 11, icon: "building" },
    { label: "Bain en Madrid", value: "1994", note: "Año en que abrió", cite: 8, icon: "flag" },
  ],
  "consultoria/sueldos": [
    {
      label: "Mínimo de entrada",
      value: "18.210,40 €",
      note: "Bruto anual, Área 4, nivel E2, 2026",
      cite: 28,
      icon: "euro",
    },
    {
      label: "Mínimo más alto",
      value: "31.021,24 €",
      note: "Bruto anual, Área 4, nivel A1, 2026",
      cite: 28,
      icon: "chart",
    },
    {
      label: "Reparto",
      value: "14 pagas",
      note: "12 mensualidades y dos extras",
      cite: 27,
      icon: "calendar",
    },
    {
      label: "Entre niveles",
      value: "80 €",
      note: "Diferencia mínima garantizada",
      cite: 28,
      icon: "layers",
    },
  ],
  "consultoria/proceso": [
    {
      label: "Proceso de BCG",
      value: "Cuatro pasos",
      note: "De la solicitud a la entrevista de equipo",
      cite: 19,
      icon: "route",
    },
    {
      label: "Nota en estrategia",
      value: "8,5/10",
      note: "Media que valora la guía de IE",
      cite: 4,
      icon: "study",
    },
    {
      label: "Caso escrito de Bain",
      value: "Tres días",
      note: "Plazo habitual para prepararlo",
      cite: 26,
      icon: "clock",
    },
  ],

  "banca-de-inversion/empresas": [
    {
      label: "Operaciones en 2025",
      value: "1.885",
      note: "Registradas en España",
      cite: 4,
      icon: "briefcase",
    },
    { label: "Valor", value: "74.648 M€", note: "Un 42 % más que en 2024", cite: 4, icon: "chart" },
    {
      label: "Banco Santander",
      value: "+400",
      note: "Jóvenes en 2026, en diez países",
      cite: 11,
      icon: "users",
    },
    {
      label: "BBVA CIB",
      value: "20",
      note: "Plazas de su programa para graduadas",
      cite: 10,
      icon: "bank",
    },
  ],
  "banca-de-inversion/sueldos": [
    {
      label: "Analista, M&A nacional",
      value: "45–50K €",
      note: "Base anual, estimación de 2026",
      cite: 6,
      icon: "euro",
    },
    {
      label: "Analista, M&A internacional",
      value: "50–65K €",
      note: "Base anual, estimación de 2026",
      cite: 6,
      icon: "euro",
    },
    {
      label: "Bonus de analista",
      value: "10–30 %",
      note: "De la base, en M&A nacional",
      cite: 6,
      icon: "chart",
    },
  ],
  "banca-de-inversion/proceso": [
    {
      label: "Santander CIB",
      value: "Ago. y sept.",
      note: "Abre prácticas y programa de graduados",
      cite: 11,
      icon: "calendar",
    },
    {
      label: "Prácticas de verano",
      value: "8 a 10 semanas",
      note: "En Alantra",
      cite: 3,
      icon: "clock",
    },
    {
      label: "Fuera de ciclo",
      value: "6 a 12 meses",
      note: "En Alantra, todo el año",
      cite: 3,
      icon: "flag",
    },
  ],
  "banca-de-inversion/personas": [
    {
      label: "IE Finance Club",
      value: "+4.000",
      note: "Estudiantes en los últimos años",
      cite: 13,
      icon: "users",
    },
    {
      label: "Santander Future Talents",
      value: "+400",
      note: "Plazas en diez países en 2026",
      cite: 11,
      icon: "map",
    },
    {
      label: "BBVA CIB",
      value: "20",
      note: "Plazas para recién graduadas",
      cite: 10,
      icon: "bank",
    },
  ],

  "big-law/perfiles": [
    {
      label: "Máster de Acceso",
      value: "60 créditos",
      note: "Más los de las prácticas externas",
      cite: 1,
      icon: "study",
    },
    {
      label: "Inglés en Uría",
      value: "80 minutos",
      note: "Prueba escrita con test y redacción",
      cite: 3,
      icon: "clock",
    },
    {
      label: "ELSA Spain",
      value: "+3.000",
      note: "Estudiantes en 24 grupos locales",
      cite: 12,
      icon: "users",
    },
  ],
  "big-law/sueldos": [
    {
      label: "Becario",
      value: "18.276 €",
      note: "Media anual bruta, 2025",
      cite: 10,
      icon: "euro",
    },
    {
      label: "Júnior",
      value: "46.026 €",
      note: "De 1 a 3 años, con variable",
      cite: 10,
      icon: "euro",
    },
    {
      label: "Asociado",
      value: "71.026 €",
      note: "De 4 a 6 años, con variable",
      cite: 10,
      icon: "euro",
    },
    {
      label: "Asociado sénior",
      value: "104.465 €",
      note: "De 7 a 9 años, con variable",
      cite: 10,
      icon: "chart",
    },
  ],
  "big-law/proceso": [
    {
      label: "Prueba estatal",
      value: "Tres horas",
      note: "Tipo test y online en 2026",
      cite: 2,
      icon: "clock",
    },
    {
      label: "Preguntas",
      value: "50 + 25",
      note: "Parte común y especialidad",
      cite: 2,
      icon: "question",
    },
    {
      label: "Nota final",
      value: "70 % y 30 %",
      note: "Prueba estatal y máster",
      cite: 2,
      icon: "chart",
    },
    {
      label: "Para el apto",
      value: "5 sobre 10",
      note: "Sin mínimo en la prueba",
      cite: 2,
      icon: "success",
    },
  ],
  "big-law/personas": [
    {
      label: "ELSA Spain",
      value: "+3.000",
      note: "Estudiantes en España",
      cite: 12,
      icon: "users",
    },
    { label: "Grupos locales", value: "24", note: "En España", cite: 12, icon: "pin" },
    { label: "Red internacional", value: "41 países", cite: 12, icon: "map" },
    {
      label: "Moot court con Uría",
      value: "2017",
      note: "Año de la primera edición",
      cite: 13,
      icon: "flag",
    },
  ],

  "private-equity/como-funciona": [
    {
      label: "TIR neta en España",
      value: "11,1 %",
      note: "Agregada, estudio de 2025",
      cite: 3,
      icon: "chart",
    },
    {
      label: "Múltiplo (TVPI)",
      value: "1,6x",
      note: "Sobre el capital invertido",
      cite: 3,
      icon: "layers",
    },
    {
      label: "Coeficiente obligatorio",
      value: "60 %",
      note: "Mínimo del activo computable",
      cite: 1,
      icon: "info",
    },
    { label: "Muestra", value: "187 fondos", note: "De 52 gestoras", cite: 3, icon: "building" },
  ],
  "private-equity/subsectores": [
    {
      label: "TIR neta, private equity",
      value: "11,6 %",
      note: "Estudio de EY-Parthenon y SpainCap",
      cite: 3,
      icon: "chart",
    },
    {
      label: "Nazca Capital",
      value: "+90 %",
      note: "De su cartera es empresa familiar",
      cite: 6,
      icon: "building",
    },
    {
      label: "Adara Ventures",
      value: "500.000 €",
      note: "Ticket inicial mínimo",
      cite: 13,
      icon: "euro",
    },
  ],
  "private-equity/empresas": [
    {
      label: "Gestoras nacionales",
      value: "52",
      note: "Activas, según EY-Parthenon y SpainCap",
      cite: 3,
      icon: "building",
    },
    {
      label: "Nazca Capital",
      value: "116",
      note: "Transacciones con 43 profesionales",
      cite: 6,
      icon: "briefcase",
    },
    { label: "Adara Ventures", value: "350 M€", note: "Bajo gestión", cite: 13, icon: "chart" },
    { label: "Samaipata", value: "210 M€", note: "Bajo gestión", cite: 12, icon: "chart" },
  ],
  "private-equity/sueldos": [
    {
      label: "Analista",
      value: "35-55K €",
      note: "Fijo anual, estimación de 2026",
      cite: 16,
      icon: "euro",
    },
    {
      label: "Asociado",
      value: "55-75K €",
      note: "Fijo anual, estimación de 2026",
      cite: 16,
      icon: "euro",
    },
    {
      label: "Bonus de analista",
      value: "10-40 %",
      note: "Sobre el fijo",
      cite: 16,
      icon: "chart",
    },
  ],
  "private-equity/proceso": [
    {
      label: "Abre solicitudes",
      value: "1 de agosto",
      note: "Warburg Pincus, ciclo de 2026",
      cite: 4,
      icon: "calendar",
    },
    { label: "Rondas", value: "Sept. y oct.", note: "Primera y segunda", cite: 4, icon: "route" },
    { label: "Incorporación", value: "Agosto de 2027", cite: 4, icon: "flag" },
  ],

  "data-science/como-funciona": [
    {
      label: "Facturación en 2025",
      value: "23.635 M€",
      note: "Consultoría y TI en España",
      cite: 1,
      icon: "chart",
    },
    { label: "Empleo", value: "298.000", note: "Profesionales", cite: 1, icon: "users" },
    {
      label: "Primer empleo",
      value: "72 %",
      note: "De las contrataciones júniores",
      cite: 1,
      icon: "success",
    },
  ],
  "data-science/el-trabajo": [
    {
      label: "Jornada máxima",
      value: "1.800 h",
      note: "Al año, por convenio",
      cite: 2,
      icon: "clock",
    },
    { label: "Vacaciones", value: "23 días", note: "Laborables al año", cite: 2, icon: "calendar" },
    {
      label: "Teletrabajo al 100 %",
      value: "18,21 €",
      note: "Compensación mínima al mes en 2026",
      cite: 2,
      icon: "euro",
    },
  ],
  "data-science/sueldos": [
    {
      label: "Entrada en software",
      value: "17.819,00 €",
      note: "Mínimo bruto anual, Área 3, 2026",
      cite: 3,
      icon: "euro",
    },
    {
      label: "Entrada en consultoría",
      value: "18.210,40 €",
      note: "Mínimo bruto anual, Área 4, 2026",
      cite: 3,
      icon: "euro",
    },
    { label: "Reparto", value: "14 pagas", cite: 2, icon: "calendar" },
    {
      label: "Entre niveles",
      value: "80 €",
      note: "Diferencia mínima garantizada",
      cite: 3,
      icon: "layers",
    },
  ],

  "inteligencia-artificial/como-funciona": [
    {
      label: "Facturación en 2025",
      value: "23.635 M€",
      note: "Consultoría y TI en España",
      cite: 4,
      icon: "chart",
    },
    { label: "Empleo", value: "298.000", note: "Profesionales", cite: 4, icon: "users" },
    { label: "Innovación", value: "6,1 %", note: "De los ingresos", cite: 4, icon: "spark" },
  ],
  "inteligencia-artificial/empresas": [
    { label: "BCG", value: "+600", note: "Empleados en España", cite: 8, icon: "users" },
    { label: "EY", value: "15", note: "Oficinas en España", cite: 14, icon: "building" },
    {
      label: "Júniores en Madrid",
      value: "60 %",
      note: "De la promoción de EY de 2023",
      cite: 14,
      icon: "pin",
    },
  ],
  "inteligencia-artificial/sueldos": [
    {
      label: "Entrada en software",
      value: "17.819,00 €",
      note: "Mínimo bruto anual, Área 3, 2026",
      cite: 6,
      icon: "euro",
    },
    {
      label: "Entrada en consultoría",
      value: "18.210,40 €",
      note: "Mínimo bruto anual, Área 4, 2026",
      cite: 6,
      icon: "euro",
    },
    { label: "Reparto", value: "14 pagas", cite: 5, icon: "calendar" },
    {
      label: "Entre niveles",
      value: "80 €",
      note: "Diferencia mínima garantizada",
      cite: 6,
      icon: "layers",
    },
  ],

  "emprendimiento/como-funciona": [
    {
      label: "Capital para una SL",
      value: "1 €",
      note: "Desde la Ley Crea y Crece",
      cite: 2,
      icon: "euro",
    },
    {
      label: "Impuesto de Sociedades",
      value: "15 %",
      note: "Primeros cuatro ejercicios positivos",
      cite: 1,
      icon: "chart",
    },
    {
      label: "Deducción para inversores",
      value: "50 %",
      note: "Sobre un máximo de 100.000 €",
      cite: 1,
      icon: "success",
    },
  ],
  "emprendimiento/empresas": [
    {
      label: "ENISA ha invertido",
      value: "1.559 M€",
      note: "En 8.689 empresas",
      cite: 3,
      icon: "bank",
    },
    {
      label: "Empresas emergentes",
      value: "2.618",
      note: "Certificadas por ENISA",
      cite: 3,
      icon: "success",
    },
    {
      label: "Lanzadera",
      value: "+2.000",
      note: "Empresas apoyadas desde 2013",
      cite: 5,
      icon: "rocket",
    },
  ],
  "emprendimiento/sueldos": [
    {
      label: "Stock options exentas",
      value: "50.000 €",
      note: "Al año en el IRPF",
      cite: 1,
      icon: "euro",
    },
    {
      label: "Autocartera",
      value: "20 %",
      note: "Del capital, como máximo",
      cite: 1,
      icon: "chart",
    },
    {
      label: "Cuota de autónomos",
      value: "100 %",
      note: "Bonificada si también trabajas por cuenta ajena",
      cite: 1,
      icon: "success",
    },
  ],
  "emprendimiento/proceso": [
    {
      label: "Capital para una SL",
      value: "1 €",
      note: "Por la ventanilla CIRCE",
      cite: 2,
      icon: "euro",
    },
    { label: "Notario", value: "60 €", note: "Con estatutos tipo", cite: 1, icon: "pen" },
    { label: "Registro", value: "40 €", note: "Con estatutos tipo", cite: 1, icon: "building" },
  ],
};

export const guideFacts = (industry: string, section: string): readonly GuideFact[] =>
  FACTS[`${industry}/${section}` as ChapterKey] ?? [];

export const GUIDE_FACTS = FACTS;
