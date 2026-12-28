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
  {
    id: "pe-lbo-palancas",
    sector: "finanzas",
    sectorLabel: EXHIBIT_SECTOR_LABELS.finanzas,
    title: "Compra apalancada (LBO): crecimiento frente a conversión de caja",
    subtitle:
      "Crecimiento anual de EBITDA (%) y conversión de EBITDA a flujo de caja libre (%) de tres candidatas ficticias al mismo múltiplo de entrada.",
    kind: "bars",
    bars: {
      caption:
        "Comparativa de crecimiento anual de EBITDA y conversión a caja libre en tres objetivos de buyout.",
      primaryMetric: {
        label: "Crecimiento anual de EBITDA (%)",
        unit: "%",
        max: 20,
      },
      secondaryMetric: {
        label: "Conversión a caja libre (%)",
        unit: "%",
        max: 100,
      },
      items: [
        {
          label: "Industrial Norte",
          primary: 14,
          primaryLabel: "14 %",
          secondary: 25,
          secondaryLabel: "25 %",
        },
        {
          label: "Salud Iberia",
          primary: 9,
          primaryLabel: "9 %",
          secondary: 82,
          secondaryLabel: "82 %",
          highlight: true,
        },
        {
          label: "Distribución Sur",
          primary: 4,
          primaryLabel: "4 %",
          secondary: 55,
          secondaryLabel: "55 %",
        },
      ],
    },
    question: "¿Cuál es la conclusión principal para abrir tu recomendación?",
    options: [
      {
        id: "a",
        text: "Elegir Industrial Norte porque su 14 % de crecimiento anual de EBITDA maximiza automáticamente el retorno en cualquier compra apalancada.",
      },
      {
        id: "b",
        text: "Priorizar Salud Iberia: combina un 9 % de crecimiento operativo con un 82 % de conversión a caja libre, lo que permite repagar deuda mucho más rápido que Industrial Norte (25 % de conversión).",
      },
      {
        id: "c",
        text: "Elegir Distribución Sur porque su crecimiento moderado del 4 % implica menos riesgo operativo que las otras dos compañías.",
      },
      {
        id: "d",
        text: "Descartar las tres candidatas porque ninguna supera a la vez el 15 % de crecimiento y el 90 % de conversión a caja.",
      },
    ],
    correctId: "b",
    synthesis:
      "En un LBO la deuda se amortiza con caja libre, no con EBITDA contable. Salud Iberia genera más del triple de caja por cada euro de EBITDA que Industrial Norte (82 % frente a 25 %), activando a la vez el desapalancamiento y un crecimiento compuesto sólido del 9 %, frente al 4 % de Distribución Sur.",
    followUp:
      "¿La baja conversión de caja de Industrial Norte se debe a capex de mantenimiento estructural o a una inversión puntual de expansión que se normalizará en dos años?",
  },
  {
    id: "biglaw-contingencias",
    sector: "consultoria",
    sectorLabel: EXHIBIT_SECTOR_LABELS.consultoria,
    title: "Due diligence legal en M&A: matriz de contingencias",
    subtitle:
      "Exposición estimada por área legal antes de firmar la compra de una sociedad objetivo ficticia valorada en 40 M€.",
    kind: "table",
    table: {
      caption:
        "Exposición máxima, probabilidad, impacto esperado y remedio contractual por área legal.",
      regionLabel: "Tabla de contingencias de due diligence legal en una operación de M&A",
      columns: [
        { label: "Área de riesgo", align: "left" },
        { label: "Exposición máx.", align: "right" },
        { label: "Probabilidad", align: "right" },
        { label: "Impacto esperado", align: "right" },
        { label: "Remedio habitual", align: "left" },
      ],
      rows: [
        {
          cells: [
            "Cambio de control (contratos clave)",
            "12,0 M€",
            "50 %",
            "6,0 M€",
            "Condición suspensiva",
          ],
          highlight: true,
        },
        {
          cells: [
            "Contingencia laboral (subcontratas)",
            "3,0 M€",
            "40 %",
            "1,2 M€",
            "Indemnidad específica",
          ],
        },
        {
          cells: [
            "Riesgo fiscal (deducciones I+D)",
            "2,0 M€",
            "30 %",
            "0,6 M€",
            "Retención en escrow",
          ],
        },
        {
          cells: [
            "Propiedad intelectual (licencias)",
            "0,8 M€",
            "25 %",
            "0,2 M€",
            "Regularización previa",
          ],
        },
      ],
    },
    question: "¿Cuál es la conclusión principal para abrir tu recomendación?",
    options: [
      {
        id: "a",
        text: "Pedir un descuento plano de 17,8 M€ sobre el precio porque es la suma de todas las exposiciones máximas detectadas.",
      },
      {
        id: "b",
        text: "Centrar la negociación en el riesgo fiscal y laboral porque las contingencias administrativas nunca prescriben tras el cierre.",
      },
      {
        id: "c",
        text: "Bloquear el cierre a la obtención de consentimientos de cambio de control: concentra el 75 % del impacto esperado (6,0 de 8,0 M€) y cubrir el resto con indemnidad específica y escrow.",
      },
      {
        id: "d",
        text: "Firmar y cerrar sin ajustes porque ningún riesgo individual supera el 50 % de probabilidad.",
      },
    ],
    correctId: "c",
    synthesis:
      "La matriz suma 8,0 M€ de impacto esperado (el 20 % del valor de la operación), pero el riesgo está concentrado en las cláusulas de cambio de control (6,0 M€, el 75 % del total). No basta con garantías posteriores si se pierden los contratos clave: exige el consentimiento previo de esos terceros como condición suspensiva y protege los 1,8 M€ laborales y fiscales mediante indemnidad específica y retención en escrow.",
    followUp:
      "¿Cuánto plazo realista requieren los terceros para firmar las renuncias al cambio de control y qué ocurre con la financiación bancaria si falta uno de los tres contratos?",
  },
  {
    id: "startup-retencion",
    sector: "datos-ia",
    sectorLabel: EXHIBIT_SECTOR_LABELS["datos-ia"],
    title: "Retención por segmento: retención bruta frente a neta (NRR)",
    subtitle:
      "Retención bruta a 12 meses (%) y retención neta de ingresos con expansión (%) en tres segmentos ficticios de una startup SaaS.",
    kind: "bars",
    bars: {
      caption:
        "Comparativa de retención bruta y retención neta de ingresos (NRR) a 12 meses por segmento.",
      primaryMetric: {
        label: "Retención bruta 12 m (%)",
        unit: "%",
        max: 100,
      },
      secondaryMetric: {
        label: "Retención neta NRR (%)",
        unit: "%",
        max: 130,
      },
      items: [
        {
          label: "Consumo B2C",
          primary: 54,
          primaryLabel: "54 %",
          secondary: 58,
          secondaryLabel: "58 %",
        },
        {
          label: "Pyme B2B",
          primary: 82,
          primaryLabel: "82 %",
          secondary: 94,
          secondaryLabel: "94 %",
        },
        {
          label: "Empresa mediana B2B",
          primary: 93,
          primaryLabel: "93 %",
          secondary: 122,
          secondaryLabel: "122 %",
          highlight: true,
        },
      ],
    },
    question: "¿Cuál es la conclusión principal para abrir tu recomendación?",
    options: [
      {
        id: "a",
        text: "Reorientar producto y equipo comercial hacia Empresa mediana B2B: es el único segmento que crece orgánicamente sin nuevas altas (NRR del 122 % y retención bruta del 93 %).",
      },
      {
        id: "b",
        text: "Invertir más en captación de Consumo B2C para compensar con volumen nuevo la pérdida anual del 42 % de sus ingresos.",
      },
      {
        id: "c",
        text: "Centrarse solo en Pyme B2B porque su retención neta del 94 % ya supera el umbral necesario para duplicar ingresos cada año.",
      },
      {
        id: "d",
        text: "Eliminar el plan de expansión de licencias porque introduce demasiada diferencia entre la retención bruta y la neta.",
      },
    ],
    correctId: "a",
    synthesis:
      "Empresa mediana B2B es el motor compuesto del negocio: retiene el 93 % de los ingresos base y expande 29 puntos adicionales por cuenta, logrando un NRR del 122 % (crece un 22 % al año incluso con cero altas nuevas). En contraste, Pyme B2B se contrae un 6 % anual y Consumo B2C pierde un 42 % de su facturación cada doce meses.",
    followUp:
      "¿Cuánto más largo es el ciclo de venta y cuánto mayor el CAC en Empresa mediana B2B, y qué funcionalidades bloquean hoy que las pymes expandan su consumo?",
  },
  {
    id: "consultoria-precios",
    sector: "consultoria",
    sectorLabel: EXHIBIT_SECTOR_LABELS.consultoria,
    title: "Elasticidad de precios B2B: impacto en ingresos y margen bruto",
    subtitle:
      "Cuatro escenarios trimestrales para un componente industrial ficticio con coste variable unitario constante de 60 €.",
    kind: "table",
    table: {
      caption:
        "Precio unitario, volumen trimestral, ingresos y margen bruto total en cuatro escenarios de precio.",
      regionLabel: "Tabla de elasticidad de precios y margen bruto en cuatro escenarios",
      columns: [
        { label: "Escenario", align: "left" },
        { label: "Precio unitario", align: "right" },
        { label: "Volumen (uds.)", align: "right" },
        { label: "Ingresos", align: "right" },
        { label: "Margen bruto total", align: "right" },
      ],
      rows: [
        {
          cells: ["Descuento (-10 %)", "90 €", "1.200", "108.000 €", "36.000 €"],
        },
        {
          cells: ["Precio actual (base)", "100 €", "1.000", "100.000 €", "40.000 €"],
        },
        {
          cells: ["Subida (+10 %)", "110 €", "920", "101.200 €", "46.000 €"],
          highlight: true,
        },
        {
          cells: ["Subida (+20 %)", "120 €", "700", "84.000 €", "42.000 €"],
        },
      ],
    },
    question: "¿Cuál es la conclusión principal para abrir tu recomendación?",
    options: [
      {
        id: "a",
        text: "Aplicar el descuento del 10 % porque maximiza tanto el volumen (1.200 unidades) como los ingresos trimestrales (108.000 €).",
      },
      {
        id: "b",
        text: "Subir el precio un 20 % porque eleva el margen unitario a 60 € por unidad y siempre conviene maximizar el margen por unidad vendida.",
      },
      {
        id: "c",
        text: "Mantener el precio actual en 100 € porque cualquier subida reduce el número de unidades vendidas.",
      },
      {
        id: "d",
        text: "Aplicar la subida del 10 %: pese a perder un 8 % de volumen, eleva el margen bruto total un 15 % (de 40.000 € a 46.000 €) y supera al descuento, que destruye 4.000 € de margen.",
      },
    ],
    correctId: "d",
    synthesis:
      "La demanda es inelástica en el tramo de +10 % pero se vuelve muy elástica al subir un 20 %. Con un coste variable de 60 €, subir el precio de 100 € a 110 € aumenta el margen unitario un 25 % (de 40 € a 50 €) con solo un 8 % menos de volumen, generando 46.000 € de margen bruto (+6.000 € sobre la base), mientras que el descuento del 10 % sube ingresos pero recorta el margen a 36.000 €.",
    followUp:
      "¿La elasticidad varía por tamaño de cliente para segmentar la subida del 10 % y cómo reaccionarían los dos competidores directos en el trimestre siguiente?",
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
