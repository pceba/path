/**
 * Fictional consulting, finance and data-science exhibit reading drill.
 * Pure TypeScript, zero runtime dependencies, zero network calls.
 */

export type ExhibitSector = "consultoria" | "finanzas" | "datos-ia";
export type ExhibitFilter = "todos" | ExhibitSector;
export type ExhibitOptionId = "a" | "b" | "c" | "d";

export const EXHIBIT_SECTORS: readonly { id: ExhibitFilter; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "consultoria", label: "Consultoría" },
  { id: "finanzas", label: "Finanzas" },
  { id: "datos-ia", label: "Datos e IA" },
];

export const EXHIBIT_SECTOR_LABELS: Record<ExhibitSector, string> = {
  consultoria: "Consultoría",
  finanzas: "Finanzas",
  "datos-ia": "Datos e IA",
};

export type ExhibitOption = {
  id: ExhibitOptionId;
  text: string;
};

export type ExhibitBarMetric = {
  label: string;
  unit: string;
  max: number;
};

export type ExhibitBarItem = {
  label: string;
  primary: number;
  primaryLabel: string;
  secondary: number;
  secondaryLabel: string;
  /** Emphasized after the user answers to connect the data to the synthesis. */
  highlight?: boolean;
};

export type ExhibitBarsData = {
  caption: string;
  primaryMetric: ExhibitBarMetric;
  secondaryMetric: ExhibitBarMetric;
  items: readonly ExhibitBarItem[];
};

export type ExhibitTableColumn = {
  label: string;
  align?: "left" | "right";
};

export type ExhibitTableRow = {
  cells: readonly string[];
  /** Emphasized after the user answers to connect the data to the synthesis. */
  highlight?: boolean;
};

export type ExhibitTableData = {
  caption: string;
  regionLabel: string;
  columns: readonly ExhibitTableColumn[];
  rows: readonly ExhibitTableRow[];
};

type ExhibitBase = {
  id: string;
  sector: ExhibitSector;
  sectorLabel: string;
  title: string;
  subtitle: string;
  question: string;
  options: readonly [ExhibitOption, ExhibitOption, ExhibitOption, ExhibitOption];
  correctId: ExhibitOptionId;
  synthesis: string;
  followUp: string;
};

export type BarsExhibit = ExhibitBase & {
  kind: "bars";
  bars: ExhibitBarsData;
};

export type TableExhibit = ExhibitBase & {
  kind: "table";
  table: ExhibitTableData;
};

export type Exhibit = BarsExhibit | TableExhibit;

export type ExhibitCheckResult = {
  correct: boolean;
  selectedId: ExhibitOptionId;
  correctId: ExhibitOptionId;
};

export const EXHIBITS: readonly Exhibit[] = [
  {
    id: "cafeterias-urbanas",
    sector: "consultoria",
    sectorLabel: EXHIBIT_SECTOR_LABELS.consultoria,
    title: "Cadena de cafeterías urbanas: ventas frente a margen",
    subtitle:
      "Facturación anual (M€) y margen EBITDA (%) de los tres formatos de tienda en España.",
    kind: "bars",
    bars: {
      caption: "Comparativa de facturación anual y margen EBITDA por formato de tienda.",
      primaryMetric: {
        label: "Facturación anual (M€)",
        unit: "M€",
        max: 40,
      },
      secondaryMetric: {
        label: "Margen EBITDA (%)",
        unit: "%",
        max: 40,
      },
      items: [
        {
          label: "Tiendas insignia",
          primary: 35,
          primaryLabel: "35 M€",
          secondary: 2,
          secondaryLabel: "2 %",
        },
        {
          label: "Locales de barrio",
          primary: 25,
          primaryLabel: "25 M€",
          secondary: 10,
          secondaryLabel: "10 %",
        },
        {
          label: "Quioscos compactos",
          primary: 20,
          primaryLabel: "20 M€",
          secondary: 34,
          secondaryLabel: "34 %",
          highlight: true,
        },
      ],
    },
    question: "¿Cuál es la conclusión principal para abrir tu recomendación?",
    options: [
      {
        id: "a",
        text: "Priorizar la expansión de quioscos y frenar nuevas tiendas insignia: los quioscos generan el 68 % del EBITDA total con solo el 25 % de la facturación.",
      },
      {
        id: "b",
        text: "Acelerar la apertura de tiendas insignia porque concentran el 44 % de las ventas y lideran la visibilidad de la marca.",
      },
      {
        id: "c",
        text: "Cerrar de inmediato los locales de barrio para operar únicamente con los dos formatos extremos.",
      },
      {
        id: "d",
        text: "Subir precios un 10 % en toda la red para igualar la facturación de los quioscos con la de las tiendas insignia.",
      },
    ],
    correctId: "a",
    synthesis:
      "La rentabilidad de la cadena depende de los quioscos compactos, no de los locales insignia. Al multiplicar ventas por margen, los quioscos aportan 6,8 M€ sobre 10 M€ de EBITDA total (68 %), mientras que las tiendas insignia solo generan 0,7 M€ (7 %) pese a concentrar 35 M€ de ingresos (44 %).",
    followUp:
      "¿El margen del 2 % en tiendas insignia viene de alquileres fijos excesivos o de baja rotación por metro cuadrado, y cuánto tráfico indirecto aportan como escaparate?",
  },
  {
    id: "saas-b2b-canales",
    sector: "datos-ia",
    sectorLabel: EXHIBIT_SECTOR_LABELS["datos-ia"],
    title: "Suscripción SaaS B2B: retención de cohortes y payback de CAC",
    subtitle:
      "Desempeño por canal de adquisición con un margen bruto mensual constante de 100 € por cuenta.",
    kind: "table",
    table: {
      caption: "Métricas de adquisición, retención anual, vida media y CAC por canal.",
      regionLabel: "Tabla de cohortes y recuperación de CAC por canal de adquisición",
      columns: [
        { label: "Canal", align: "left" },
        { label: "Altas / mes", align: "right" },
        { label: "Retención 12 m", align: "right" },
        { label: "Vida media", align: "right" },
        { label: "CAC", align: "right" },
        { label: "Payback CAC", align: "right" },
      ],
      rows: [
        {
          cells: ["Búsqueda de pago", "180", "28 %", "10 meses", "1.400 €", "14 meses"],
        },
        {
          cells: ["Contenido orgánico", "70", "61 %", "25 meses", "900 €", "9 meses"],
        },
        {
          cells: ["Socios y referencias", "50", "78 %", "50 meses", "500 €", "5 meses"],
          highlight: true,
        },
      ],
    },
    question: "¿Cuál es la conclusión principal para abrir tu recomendación?",
    options: [
      {
        id: "a",
        text: "Mantener el gasto en búsqueda de pago porque aporta el 60 % de las altas mensuales y acelera el crecimiento de clientes.",
      },
      {
        id: "b",
        text: "Recortar búsqueda de pago y escalar socios y referencias: el canal de pago pierde 400 € por cuenta (payback de 14 meses frente a 10 de vida media), mientras socios aporta 225.000 € netos por cohorte.",
      },
      {
        id: "c",
        text: "Concentrar toda la inversión en contenido orgánico porque combina volumen intermedio con una retención anual superior al 60 %.",
      },
      {
        id: "d",
        text: "Subir el precio un 20 % solo a las cuentas de socios para compensar las pérdidas del canal de búsqueda de pago.",
      },
    ],
    correctId: "b",
    synthesis:
      "Búsqueda de pago destruye valor en cada cohorte: con 100 €/mes de margen bruto, su LTV es de 1.000 € frente a 1.400 € de CAC (ratio 0,7x y pérdida neta de 72.000 € al mes en 180 altas). En cambio, socios y referencias alcanza 5.000 € de LTV con 500 € de CAC (ratio 10x), generando 225.000 € netos por cohorte pese a representar solo el 17 % de las altas.",
    followUp:
      "¿Qué techo de volumen tiene el canal de socios antes de encarecerse y existe algún segmento concreto dentro de búsqueda de pago con payback inferior a 10 meses?",
  },
  {
    id: "comparables-ev-ebitda",
    sector: "finanzas",
    sectorLabel: EXHIBIT_SECTOR_LABELS.finanzas,
    title: "Comparables de valoración: EV/EBITDA frente a crecimiento",
    subtitle:
      "Cuatro comparables europeos de software B2B según su múltiplo EV/EBITDA (x) y crecimiento anual de EBITDA (%).",
    kind: "bars",
    bars: {
      caption:
        "Comparativa de múltiplo EV/EBITDA y crecimiento anual de EBITDA entre cuatro pares.",
      primaryMetric: {
        label: "Múltiplo EV/EBITDA (x)",
        unit: "x",
        max: 16,
      },
      secondaryMetric: {
        label: "Crecimiento EBITDA (%)",
        unit: "%",
        max: 20,
      },
      items: [
        {
          label: "NorteTech",
          primary: 14,
          primaryLabel: "14,0x",
          secondary: 12,
          secondaryLabel: "12 %",
        },
        {
          label: "IberCloud",
          primary: 12.5,
          primaryLabel: "12,5x",
          secondary: 11,
          secondaryLabel: "11 %",
        },
        {
          label: "VegaSistemas",
          primary: 8.5,
          primaryLabel: "8,5x",
          secondary: 17,
          secondaryLabel: "17 %",
          highlight: true,
        },
        {
          label: "SolisData",
          primary: 11.5,
          primaryLabel: "11,5x",
          secondary: 9,
          secondaryLabel: "9 %",
        },
      ],
    },
    question: "¿Cuál es la conclusión principal para abrir tu recomendación?",
    options: [
      {
        id: "a",
        text: "NorteTech es la compra más atractiva porque su múltiplo de 14,0x refleja la mayor confianza del mercado.",
      },
      {
        id: "b",
        text: "SolisData ofrece la mejor entrada porque cotiza a 11,5x, por debajo de NorteTech e IberCloud.",
      },
      {
        id: "c",
        text: "VegaSistemas destaca como candidata infravalorada: cotiza a 8,5x (un 32 % por debajo de la mediana de 12,5x del resto) pese a liderar el crecimiento con un 17 %.",
      },
      {
        id: "d",
        text: "Los cuatro múltiplos están alineados con el crecimiento de cada firma, por lo que no hay brecha de valoración clara.",
      },
    ],
    correctId: "c",
    synthesis:
      "VegaSistemas cotiza con un descuento severo respecto a su crecimiento: su ratio múltiplo/crecimiento es de 0,50 (8,5x entre 17 %), menos de la mitad que sus tres pares (entre 1,14 y 1,28). Si convergiera solo a la mediana de 12,5x del resto del grupo, su valor empresa aumentaría un 47 %.",
    followUp:
      "¿Qué factor explica hoy ese descuento en VegaSistemas (concentración de ingresos en pocos clientes, menor conversión de caja libre o riesgo de deuda)?",
  },
  {
    id: "logistica-ecommerce",
    sector: "consultoria",
    sectorLabel: EXHIBIT_SECTOR_LABELS.consultoria,
    title: "Comercio electrónico: impacto de bajar el umbral de envío gratis",
    subtitle:
      "Economía unitaria mensual antes y después de reducir el pedido mínimo con envío gratuito de 50 € a 25 € (margen bruto del 40 %).",
    kind: "table",
    table: {
      caption: "Comparativa de pedidos, ticket medio y margen de contribución por pedido.",
      regionLabel: "Tabla de economía unitaria antes y después del cambio de umbral de envío",
      columns: [
        { label: "Métrica", align: "left" },
        { label: "Antes (50 €)", align: "right" },
        { label: "Después (25 €)", align: "right" },
        { label: "Variación", align: "right" },
      ],
      rows: [
        {
          cells: ["Pedidos mensuales", "10.000", "13.000", "+30,0 %"],
        },
        {
          cells: ["Ticket medio", "55,0 €", "45,0 €", "-18,2 %"],
        },
        {
          cells: ["Margen bruto / pedido (40 %)", "22,0 €", "18,0 €", "-18,2 %"],
        },
        {
          cells: ["Coste logístico neto / pedido", "5,0 €", "7,5 €", "+50,0 %"],
        },
        {
          cells: ["Pasarela y empaquetado / pedido", "2,0 €", "2,0 €", "0,0 %"],
        },
        {
          cells: ["Margen de contribución / pedido", "15,0 €", "8,5 €", "-43,3 %"],
          highlight: true,
        },
      ],
    },
    question: "¿Cuál es la conclusión principal para abrir tu recomendación?",
    options: [
      {
        id: "a",
        text: "Mantener el umbral en 25 € porque dispara el volumen de pedidos un 30 % y eleva la facturación mensual de 550.000 € a 585.000 €.",
      },
      {
        id: "b",
        text: "Renegociar la pasarela de pago y el empaquetado para recuperar los 6,5 € perdidos en cada pedido.",
      },
      {
        id: "c",
        text: "Subir el margen bruto del catálogo del 40 % al 55 % sin tocar la política de envíos para volver a los 150.000 €.",
      },
      {
        id: "d",
        text: "Revertir o reajustar el umbral: aunque suben pedidos e ingresos, el cambio de mezcla de cesta reduce la contribución total de 150.000 € a 110.500 € al mes (-26 %).",
      },
    ],
    correctId: "d",
    synthesis:
      "Bajar el umbral a 25 € rompió el incentivo a agrupar artículos en una sola compra: el ticket medio bajó de 55 € a 45 € (-4 € de margen bruto por pedido) y el coste logístico neto creció 2,5 €. Así, la contribución unitaria cayó de 15 € a 8,5 € (-43 %), por lo que 13.000 pedidos solo aportan 110.500 € frente a los 150.000 € previos (39.500 € menos al mes).",
    followUp:
      "¿El umbral de 25 € atrajo clientes nuevos con alta tasa de recompra posterior, o simplemente dividió en dos envíos pedidos que antes iban juntos?",
  },
  {
    id: "modelo-fraude-umbral",
    sector: "datos-ia",
    sectorLabel: EXHIBIT_SECTOR_LABELS["datos-ia"],
    title: "Modelo antifraude: elección del umbral operativo",
    subtitle:
      "Tres puntos de corte sobre una base diaria de 100 fraudes reales (500 € de pérdida media) y 20 € por cada alerta revisada manualmente.",
    kind: "table",
    table: {
      caption:
        "Precisión, recall, falsos positivos diarios y coste de revisión manual para tres umbrales.",
      regionLabel: "Tabla de evaluación de tres umbrales del modelo antifraude",
      columns: [
        { label: "Umbral", align: "left" },
        { label: "Precisión", align: "right" },
        { label: "Recall", align: "right" },
        { label: "Falsos pos. / día", align: "right" },
        { label: "Revisión / día", align: "right" },
      ],
      rows: [
        {
          cells: ["0,30 (agresivo)", "10 %", "90 %", "810", "18.000 €"],
        },
        {
          cells: ["0,60 (equilibrado)", "40 %", "80 %", "120", "4.000 €"],
          highlight: true,
        },
        {
          cells: ["0,85 (conservador)", "80 %", "60 %", "15", "1.500 €"],
        },
      ],
    },
    question: "¿Cuál es la conclusión principal para abrir tu recomendación?",
    options: [
      {
        id: "a",
        text: "Operar en el umbral 0,60 porque minimiza el coste total diario en 14.000 € (4.000 € de revisión más 10.000 € de fraude escapado), frente a 23.000 € en 0,30 y 21.500 € en 0,85.",
      },
      {
        id: "b",
        text: "Elegir el umbral 0,30 porque logra un 90 % de recall y limita el fraude no detectado a solo 5.000 € al día.",
      },
      {
        id: "c",
        text: "Elegir el umbral 0,85 porque alcanza un 80 % de precisión y recorta el gasto operativo de revisión a 1.500 € diarios.",
      },
      {
        id: "d",
        text: "Descartar el modelo porque ningún umbral supera simultáneamente el 80 % de precisión y el 80 % de recall.",
      },
    ],
    correctId: "a",
    synthesis:
      "El umbral óptimo en producción minimiza el coste económico total, no una métrica aislada. En 0,60 se combinan 4.000 € de revisión manual y 10.000 € de fraude no detectado (20 casos por 500 €) para un total de 14.000 €/día, ahorrando 9.000 €/día frente a 0,30 y 7.500 €/día frente a 0,85.",
    followUp:
      "¿Podemos usar un umbral más estricto solo en transacciones superiores a 1.000 € y qué impacto tiene cada falso positivo en el abandono de clientes legítimos?",
  },
  {
    id: "expansion-regional-espana",
    sector: "finanzas",
    sectorLabel: EXHIBIT_SECTOR_LABELS.finanzas,
    title: "Expansión regional en España: demanda frente a saturación",
    subtitle:
      "Demanda anual direccionable (M€) y densidad competitiva (operadores por 100.000 habitantes) para asignar capital de apertura.",
    kind: "bars",
    bars: {
      caption:
        "Comparativa de demanda anual direccionable y densidad competitiva en cuatro ciudades.",
      primaryMetric: {
        label: "Demanda direccionable (M€)",
        unit: "M€",
        max: 50,
      },
      secondaryMetric: {
        label: "Operadores / 100 mil hab.",
        unit: "op.",
        max: 25,
      },
      items: [
        {
          label: "Madrid",
          primary: 48,
          primaryLabel: "48 M€",
          secondary: 24,
          secondaryLabel: "24 op.",
        },
        {
          label: "Barcelona",
          primary: 36,
          primaryLabel: "36 M€",
          secondary: 20,
          secondaryLabel: "20 op.",
        },
        {
          label: "Valencia",
          primary: 30,
          primaryLabel: "30 M€",
          secondary: 8,
          secondaryLabel: "8 op.",
          highlight: true,
        },
        {
          label: "Sevilla",
          primary: 14,
          primaryLabel: "14 M€",
          secondary: 7,
          secondaryLabel: "7 op.",
        },
      ],
    },
    question: "¿Cuál es la conclusión principal para abrir tu recomendación?",
    options: [
      {
        id: "a",
        text: "Entrar primero en Madrid porque sus 48 M€ de demanda direccionable garantizan la mayor escala posible desde el primer año.",
      },
      {
        id: "b",
        text: "Priorizar Valencia: concentra 30 M€ de demanda (más del 60 % de Madrid) con solo un tercio de su densidad competitiva (8 frente a 24 operadores).",
      },
      {
        id: "c",
        text: "Elegir Sevilla por tener la menor competencia (7 operadores por 100.000 habitantes), lo que asegura un liderazgo rápido.",
      },
      {
        id: "d",
        text: "Repartir el capital a partes iguales entre Madrid y Barcelona porque juntas suman el 66 % de la demanda de las cuatro plazas.",
      },
    ],
    correctId: "b",
    synthesis:
      "Valencia ofrece el mejor retorno potencial entre tamaño de mercado y espacio competitivo: su relación demanda/densidad es de 3,75 (30 M€ entre 8), casi el doble que Madrid (2,0), Barcelona (1,8) o Sevilla (2,0). Capturar cuota inicial exige menos esfuerzo comercial que en plazas saturadas y multiplica por más de dos el mercado de Sevilla.",
    followUp:
      "¿Cómo varían los alquileres por metro cuadrado, la disponibilidad de personal cualificado y el payback por centro en Valencia frente a Madrid?",
  },
];

/** Returns all exhibits for "todos", or only those matching the chosen sector. */
export function filterExhibits(filter: ExhibitFilter): readonly Exhibit[] {
  if (filter === "todos") return EXHIBITS;
  return EXHIBITS.filter((exhibit) => exhibit.sector === filter);
}

/** Evaluates a selected multiple-choice option against the exhibit's strongest takeaway. */
export function checkExhibitAnswer(
  exhibit: Exhibit,
  selectedId: ExhibitOptionId,
): ExhibitCheckResult {
  return {
    correct: selectedId === exhibit.correctId,
    selectedId,
    correctId: exhibit.correctId,
  };
}
