import type { Source } from "@/components/ui/Sources";

/** Front matter shared by every Private Equity guide chapter (AGENTS.md rule 8). */
export const meta = {
  reviewer: "pendiente",
  reviewed_at: "2026-12-26",
  next_review: "2027-06-26",
} as const;

/** Numbered sources: `<Cite n={1} />` points at sources[0], and so on. */
export const sources: Source[] = [
  {
    title:
      "Ley 22/2014, de 12 de noviembre, por la que se regulan las entidades de capital-riesgo, otras entidades de inversión colectiva de tipo cerrado y las sociedades gestoras de entidades de inversión colectiva de tipo cerrado",
    url: "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2014-11714",
    publisher: "Boletín Oficial del Estado (BOE)",
    accessed: "2026-12-26",
  },
  {
    title:
      "Ley 28/2022, de 21 de diciembre, de fomento del ecosistema de las empresas emergentes (Disposición adicional 53ª LIRPF sobre carried interest)",
    url: "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2022-21739",
    publisher: "Boletín Oficial del Estado (BOE)",
    accessed: "2026-12-26",
  },
  {
    title:
      "El capital privado en España confirma su capacidad de generar valor con una TIR neta del 11,1% (IV Estudio de rentabilidad EY-Parthenon y SpainCap)",
    url: "https://www.ey.com/es_es/newsroom/2025/12/el-capital-privado-en-espana-confirma-su-capacidad-de-generar-valor-con-una-tir-neta-del-11",
    publisher: "EY España y SpainCap",
    accessed: "2026-12-26",
  },
  {
    title: "Europe Analyst Programme",
    url: "https://europe.warburgpincus.com/analyst-programme/",
    publisher: "Warburg Pincus Europe",
    accessed: "2026-12-26",
  },
  {
    title: "MCH Private Equity: apoyo activo a medianas empresas",
    url: "https://mch.es/",
    publisher: "MCH Private Equity",
    accessed: "2026-12-26",
  },
  {
    title: "Nazca Capital: estrategias, cifras y trayectoria",
    url: "https://www.nazca.es/",
    publisher: "Nazca Capital",
    accessed: "2026-12-26",
  },
  {
    title: "Proa Capital",
    url: "https://proacapital.com/",
    publisher: "Proa Capital",
    accessed: "2026-12-26",
  },
  {
    title: "Abac Capital",
    url: "https://www.abaccapital.com/en/",
    publisher: "Abac Capital",
    accessed: "2026-12-26",
  },
  {
    title: "Realza Capital",
    url: "https://www.realzacapital.com/",
    publisher: "Realza Capital",
    accessed: "2026-12-26",
  },
  {
    title: "Suma Capital: inversión responsable y sostenibilidad",
    url: "https://sumacapital.com/",
    publisher: "Suma Capital",
    accessed: "2026-12-26",
  },
  {
    title: "PAI Partners: Spain Office",
    url: "https://www.paipartners.com/office/spain",
    publisher: "PAI Partners",
    accessed: "2026-12-26",
  },
  {
    title: "Samaipata: venture capital en Europa y Madrid",
    url: "https://www.samaipata.vc/",
    publisher: "Samaipata",
    accessed: "2026-12-26",
  },
  {
    title: "Adara Ventures: deep tech venture capital",
    url: "https://www.adara.vc/",
    publisher: "Adara Ventures",
    accessed: "2026-12-26",
  },
  {
    title: "Nauta Capital: early-stage B2B software VC",
    url: "https://www.nautacapital.com/",
    publisher: "Nauta Capital",
    accessed: "2026-12-26",
  },
  {
    title: "Invest Europe: European private equity and venture capital association",
    url: "https://www.investeurope.eu/",
    publisher: "Invest Europe",
    accessed: "2026-12-26",
  },
  {
    title:
      "Estudio de Remuneración 2026 (España), sección Investment Banking / Private Equity / Fondos de deuda",
    url: "https://eiposgrados.com/wp-content/uploads/2026/06/Estudio-de-Remuneracion-2026-Michael-Page-Spain.pdf",
    publisher: "Michael Page (copia alojada por EIP Business School)",
    accessed: "2026-11-27",
  },
];

/** Items that still need primary verification or named PE reviewer sign-off. */
export const todoVerify = [
  "sueldos: Michael Page 2026 Spain Private Equity table is cited as a market estimate; carried interest distributions and London PE pay lack open primary datasets.",
  "proceso: Spanish mid-market off-cycle hiring timelines and firm-specific LBO modelling test formats rely on practitioner experience until direct fund career pages publish them.",
  "el-trabajo: weekly hours in Spanish private equity funds have no open public survey and are intentionally omitted.",
  "review: assign a named Spain-based Private Equity practitioner before promoting reviewer from pendiente and enabling search indexing.",
] as const;
