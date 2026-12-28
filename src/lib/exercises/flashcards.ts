/**
 * Spaced-repetition (Leitner) interview concept flashcards across all 7 industries.
 * Pure TypeScript, zero runtime dependencies, zero network calls.
 */

import type { IndustrySlug } from "../../../content/catalog";
import { recordStudyActivity } from "@/lib/study/activity";

export const FLASHCARDS_KEY = "path:flashcards.v1";
export const FLASHCARDS_EVENT = "path:flashcards-change";

export type FlashcardIndustry = IndustrySlug;
export type FlashcardFilter = "todos" | FlashcardIndustry;
export type FlashcardRating = "again" | "hard" | "good";

export type Flashcard = {
  id: string;
  industry: FlashcardIndustry;
  industryLabel: string;
  topic: string;
  question: string;
  answer: string;
  tip: string;
};

export type FlashcardProgress = {
  /** Leitner box from 1 (revisit now) to 5 (long-term mastery). Mastered when >= 3. */
  box: number;
  /** Epoch milliseconds when this card becomes due again. */
  dueAt: number;
  /** Total times this card has been rated. */
  reviews: number;
  lastRating: FlashcardRating;
};

export type FlashcardState = Record<string, FlashcardProgress>;

export type FlashcardQueueFilter =
  | FlashcardFilter
  | {
      industry: FlashcardFilter;
      dueOnly?: boolean;
    };

export const FLASHCARD_INDUSTRY_LABELS: Record<FlashcardIndustry, string> = {
  consultoria: "Consultoría",
  "banca-de-inversion": "Banca de inversión",
  "big-law": "Big Law",
  "private-equity": "Private equity",
  "inteligencia-artificial": "IA",
  "data-science": "Data science",
  emprendimiento: "Emprendimiento",
};

export const FLASHCARD_INDUSTRIES: readonly { id: FlashcardFilter; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "consultoria", label: FLASHCARD_INDUSTRY_LABELS.consultoria },
  { id: "banca-de-inversion", label: FLASHCARD_INDUSTRY_LABELS["banca-de-inversion"] },
  { id: "big-law", label: FLASHCARD_INDUSTRY_LABELS["big-law"] },
  { id: "private-equity", label: FLASHCARD_INDUSTRY_LABELS["private-equity"] },
  { id: "inteligencia-artificial", label: FLASHCARD_INDUSTRY_LABELS["inteligencia-artificial"] },
  { id: "data-science", label: FLASHCARD_INDUSTRY_LABELS["data-science"] },
  { id: "emprendimiento", label: FLASHCARD_INDUSTRY_LABELS.emprendimiento },
];

export const FLASHCARDS: readonly Flashcard[] = [
  /* --------------------------------------------------------------- Consultoría (6) */
  {
    id: "cons-mece",
    industry: "consultoria",
    industryLabel: FLASHCARD_INDUSTRY_LABELS.consultoria,
    topic: "Estructuración",
    question: "¿Qué significa construir un árbol MECE y por qué importa al abrir un caso?",
    answer:
      "MECE significa Mutuamente Excluyente y Colectivamente Exhaustivo: las ramas no se solapan entre sí y juntas cubren todo el problema sin dejar huecos relevantes.",
    tip: "Comprueba en voz alta que no mezclas causas con síntomas ni repites la misma variable en dos ramas.",
  },
  {
    id: "cons-piramide",
    industry: "consultoria",
    industryLabel: FLASHCARD_INDUSTRY_LABELS.consultoria,
    topic: "Síntesis ejecutiva",
    question: "¿Cómo se cierra una recomendación siguiendo el principio de la pirámide?",
    answer:
      "Empiezas con la respuesta directa, la respaldas con dos o tres argumentos cuantificados y terminas señalando los principales riesgos y los siguientes pasos concretos.",
    tip: "Dedica cinco segundos a respirar antes de resumir: evita narrar el orden en que descubriste los datos.",
  },
  {
    id: "cons-rentabilidad",
    industry: "consultoria",
    industryLabel: FLASHCARD_INDUSTRY_LABELS.consultoria,
    topic: "Rentabilidad",
    question: "¿Cómo descompones una caída de beneficio antes de pedir el primer dato?",
    answer:
      "Beneficio equivale a ingresos menos costes. Los ingresos se abren en precio por volumen (y mezcla de producto o canal); los costes, en fijos y variables por unidad.",
    tip: "Pregunta primero si la caída es propia de la empresa o afecta a todo el sector para acotar el diagnóstico.",
  },
  {
    id: "cons-market-sizing",
    industry: "consultoria",
    industryLabel: FLASHCARD_INDUSTRY_LABELS.consultoria,
    topic: "Estimación de mercado",
    question: "¿Cuándo conviene estimar un mercado de arriba abajo frente a de abajo arriba?",
    answer:
      "De arriba abajo parte de población u hogares y aplica filtros de demanda; de abajo arriba parte de unidades de oferta (tiendas, plazas, clientes activos) y su facturación media.",
    tip: "Cuando termines un cálculo, haz una comprobación rápida de orden de magnitud desde el enfoque opuesto.",
  },
  {
    id: "cons-costes-hundidos",
    industry: "consultoria",
    industryLabel: FLASHCARD_INDUSTRY_LABELS.consultoria,
    topic: "Decisión económica",
    question: "¿Qué papel tienen los costes hundidos y el coste de oportunidad en una decisión?",
    answer:
      "Los costes ya incurridos e irrecuperables no deben influir en la decisión futura; lo que cuenta son los flujos incrementales futuros y el valor de la mejor alternativa descartada.",
    tip: "Dilo de forma explícita si un enunciado menciona una inversión pasada para demostrar criterio económico.",
  },
  {
    id: "cons-elasticidad",
    industry: "consultoria",
    industryLabel: FLASHCARD_INDUSTRY_LABELS.consultoria,
    topic: "Precios y mezcla",
    question:
      "¿Por qué una subida de precio puede aumentar el beneficio incluso si cae el volumen?",
    answer:
      "Cada euro extra de precio va íntegro al margen bruto, mientras que vender menos unidades ahorra costes variables. Si la demanda es poco elástica, el margen total sube.",
    tip: "En casos de precios, calcula siempre el impacto sobre el margen de contribución total y no solo sobre ingresos.",
  },

  /* ------------------------------------------------------- Banca de inversión (6) */
  {
    id: "ib-tres-estados",
    industry: "banca-de-inversion",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["banca-de-inversion"],
    topic: "Contabilidad",
    question: "¿Cómo impacta un gasto adicional de amortización en los tres estados financieros?",
    answer:
      "En resultados baja el EBIT y, tras impuestos, el beneficio neto. En flujo de caja se suma de vuelta porque no sale efectivo, así que la caja sube por el ahorro fiscal. En balance baja el activo fijo, sube la caja y baja el patrimonio neto.",
    tip: "Recorre siempre los tres estados en el mismo orden (resultados, flujo de caja y balance) y verifica que el balance cuadre.",
  },
  {
    id: "ib-ev-equity",
    industry: "banca-de-inversion",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["banca-de-inversion"],
    topic: "Valoración",
    question:
      "¿Cuál es la diferencia entre valor de empresa (EV) y valor del capital (Equity Value)?",
    answer:
      "El valor del capital es lo que corresponde a los accionistas; el valor de empresa refleja el valor del negocio operativo para todos los proveedores de capital: Equity Value más deuda financiera, participaciones preferentes y minoritarios, menos caja disponible.",
    tip: "Asegúrate de emparejar numerador y denominador: EV con EBITDA o EBIT, y Equity Value con beneficio neto.",
  },
  {
    id: "ib-dcf-wacc",
    industry: "banca-de-inversion",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["banca-de-inversion"],
    topic: "Valoración",
    question: "¿Qué componentes tiene un DCF y cómo cambia la valoración al mover el WACC?",
    answer:
      "Un DCF proyecta los flujos de caja libres no apalancados y un valor terminal, descontándolos al coste medio ponderado del capital (WACC). Al subir el WACC baja el valor presente; al bajar, sube.",
    tip: "Menciona que el valor terminal suele concentrar una gran parte del valor total y por eso exige contrastar la tasa de crecimiento perpetuo.",
  },
  {
    id: "ib-multiplos",
    industry: "banca-de-inversion",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["banca-de-inversion"],
    topic: "Valoración",
    question:
      "¿Cuándo prefieres EV/EBITDA frente a PER para comparar dos empresas del mismo sector?",
    answer:
      "EV/EBITDA aísla el negocio operativo de la estructura de deuda, los impuestos y las políticas de amortización. El PER es útil cuando el endeudamiento es similar o en sectores financieros donde la deuda forma parte del negocio.",
    tip: "Añade que en negocios muy intensivos en inversión en activos (capex), EV/EBIT o EV/(EBITDA menos capex) refleja mejor la realidad económica.",
  },
  {
    id: "ib-acrecion-dilucion",
    industry: "banca-de-inversion",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["banca-de-inversion"],
    topic: "M&A",
    question:
      "En una compra pagada con acciones, ¿cuándo es acretiva en beneficio por acción (BPA)?",
    answer:
      "Sin sinergias, una operación pagada íntegramente en acciones suele ser acretiva si el PER del comprador es mayor que el PER implícito pagado por la adquirida, porque el comprador compra beneficios más baratos que los suyos.",
    tip: "Aclara que la acreción contable en BPA no prueba por sí sola creación de valor económico si se paga por encima del valor intrínseco.",
  },
  {
    id: "ib-sinergias",
    industry: "banca-de-inversion",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["banca-de-inversion"],
    topic: "M&A",
    question:
      "¿Por qué los compradores descuentan más las sinergias de ingresos que las de costes?",
    answer:
      "Las sinergias de costes (duplicidades administrativas, compras conjuntas) dependen de decisiones internas y tienen mayor visibilidad; las de ingresos (venta cruzada) dependen de la reacción de clientes y competidores.",
    tip: "Recuerda restar los costes únicos de integración y el plazo de ejecución antes de sumar sinergias al precio máximo.",
  },

  /* ------------------------------------------------------------------- Big Law (6) */
  {
    id: "law-due-diligence",
    industry: "big-law",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["big-law"],
    topic: "M&A y Mercantil",
    question: "¿Cuál es el objetivo práctico de una due diligence legal en una compraventa?",
    answer:
      "Identificar contingencias jurídicas y riesgos ocultos de la sociedad objetivo para traducirlos en decisiones concretas: ajustar el precio, exigir garantías o indemnidades específicas, fijar condiciones previas al cierre o descartar la operación.",
    tip: "Distingue entre hallazgos subsanables antes del cierre y riesgos estructurales que cambian la ecuación económica del cliente.",
  },
  {
    id: "law-rw-indemnidades",
    industry: "big-law",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["big-law"],
    topic: "Contratos de compraventa",
    question:
      "¿Qué diferencia hay entre manifestaciones y garantías (R&W) e indemnidades específicas?",
    answer:
      "Las manifestaciones y garantías reparten el riesgo de contingencias desconocidas sujetas a límites de importe y plazo; las indemnidades específicas cubren riesgos ya identificados en la due diligence, normalmente desde el primer euro y sin los mismos techos.",
    tip: "Explica quién asume el riesgo en cada herramienta desde el punto de vista comercial del comprador y del vendedor.",
  },
  {
    id: "law-cambio-control",
    industry: "big-law",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["big-law"],
    topic: "Riesgo contractual",
    question: "¿Qué es una cláusula de cambio de control y qué problema genera en una adquisición?",
    answer:
      "Permite a una contraparte (cliente, proveedor o banco) resolver o renegociar un contrato si cambia la mayoría accionarial de la compañía. Si afecta a contratos esenciales, la operación puede perder su base comercial tras el cierre.",
    tip: "Propón como solución solicitar el consentimiento previo del tercero como condición suspensiva antes de cerrar la compra.",
  },
  {
    id: "law-signing-closing",
    industry: "big-law",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["big-law"],
    topic: "Estructura de operación",
    question:
      "¿Por qué se separan a veces la firma (signing) y el cierre (closing) de una operación?",
    answer:
      "Se separan cuando el traspaso efectivo depende de hitos previos que llevan tiempo, como autorizaciones de competencia, permisos regulatorios, financiación bancaria o consentimientos de terceros, protegiendo el negocio con obligaciones de gestión ordinaria en el intervalo.",
    tip: "Menciona el riesgo de deterioro relevante del negocio entre firma y cierre y cómo se regula en el contrato.",
  },
  {
    id: "law-pacto-socios",
    industry: "big-law",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["big-law"],
    topic: "Gobierno corporativo",
    question:
      "¿Para qué sirven las cláusulas de arrastre (drag-along) y acompañamiento (tag-along)?",
    answer:
      "El drag-along protege al socio mayoritario al obligar a los minoritarios a vender en las mismas condiciones si llega una oferta por toda la empresa; el tag-along protege al minoritario permitiéndole sumarse a la venta del mayoritario en igualdad de condiciones.",
    tip: "Resume siempre en una frase a qué parte protege cada cláusula y qué conflicto evita en una futura salida.",
  },
  {
    id: "law-share-asset-deal",
    industry: "big-law",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["big-law"],
    topic: "Compraventa de empresas",
    question:
      "¿Qué diferencia básica existe entre comprar participaciones (share deal) o activos (asset deal)?",
    answer:
      "En un share deal el comprador adquiere la sociedad completa con sus contratos y pasivos históricos; en un asset deal selecciona qué activos y pasivos concretos adquiere, pero suele requerir más consentimientos de cesión de contratos y trámites individuales.",
    tip: "Conecta la elección con el nivel de contingencias históricas detectadas y la complejidad de ceder contratos clave.",
  },

  /* ------------------------------------------------------------ Private equity (6) */
  {
    id: "pe-tres-palancas",
    industry: "private-equity",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["private-equity"],
    topic: "LBO",
    question: "¿Cuáles son las tres fuentes principales de creación de valor en un LBO?",
    answer:
      "Crecimiento del EBITDA (más ventas o mayor margen operativo), reducción de deuda con la caja libre generada por el negocio (desapalancamiento) y expansión del múltiplo de valoración entre la entrada y la salida.",
    tip: "Señala que un inversor prudente evita depender solo de la expansión de múltiplo porque es la palanca menos controlable.",
  },
  {
    id: "pe-candidata-ideal",
    industry: "private-equity",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["private-equity"],
    topic: "Tesis de inversión",
    question:
      "¿Qué características hacen atractiva a una compañía para una compra apalancada (LBO)?",
    answer:
      "Flujos de caja estables y predecibles, alta conversión de EBITDA en caja libre (bajo capex de mantenimiento y capital circulante contenido), posición competitiva defendible, baja ciclicidad y palancas claras de mejora operativa.",
    tip: "Si una empresa crece mucho pero quema caja en inventario o capex, explica por qué limita su capacidad de endeudamiento.",
  },
  {
    id: "pe-irr-moic",
    industry: "private-equity",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["private-equity"],
    topic: "Retornos",
    question: "¿Qué diferencia hay entre la TIR (IRR) y el múltiplo sobre el capital (MoIC)?",
    answer:
      "El MoIC mide cuántas veces multiplicas el dinero invertido sin tener en cuenta el plazo; la TIR mide la rentabilidad anual compuesta e incorpora el tiempo que el capital permanece invertido.",
    tip: "Explica por qué los fondos miran ambos juntos: una salida muy rápida puede dar una TIR alta con poca ganancia absoluta en euros.",
  },
  {
    id: "pe-tramos-deuda",
    industry: "private-equity",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["private-equity"],
    topic: "Financiación",
    question: "¿En qué se diferencian la deuda senior y la deuda subordinada en un LBO?",
    answer:
      "La deuda senior tiene prioridad de cobro y garantías sobre activos, por lo que exige un interés menor pero impone cláusulas financieras más estrictas; la deuda subordinada cobra después, soporta mayor riesgo y exige un rendimiento más alto.",
    tip: "Conecta la estructura de deuda con el riesgo operativo: cuanto más volátil sea el EBITDA, menor debe ser el apalancamiento.",
  },
  {
    id: "pe-fcf-conversion",
    industry: "private-equity",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["private-equity"],
    topic: "Caja y deuda",
    question:
      "¿Por qué dos empresas con el mismo EBITDA pueden tener capacidades muy distintas de repagar deuda?",
    answer:
      "Porque la deuda se paga con caja libre, no con EBITDA. Hay que restar impuestos, intereses, inversión en activos de mantenimiento (capex) y variaciones de capital circulante (clientes, existencias y proveedores).",
    tip: "En una entrevista de PE, pregunta siempre por el capex recurrente y las necesidades de circulante al crecer.",
  },
  {
    id: "pe-salida",
    industry: "private-equity",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["private-equity"],
    topic: "Salida (Exit)",
    question:
      "¿Cuáles son las vías habituales de salida para un fondo de private equity y qué exige cada una?",
    answer:
      "Venta a un comprador estratégico (que puede pagar sinergias), venta a otro fondo de mayor tamaño (buyout secundario) o salida a bolsa (IPO), que exige mayor escala, gobierno corporativo sólido y liquidez gradual.",
    tip: "Relaciona la tesis inicial con quién será el comprador lógico al cabo de unos años y qué métrica valorará más.",
  },

  /* -------------------------------------------------- Inteligencia artificial (6) */
  {
    id: "ia-precision-recall",
    industry: "inteligencia-artificial",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["inteligencia-artificial"],
    topic: "Evaluación de modelos",
    question:
      "¿Cómo decides entre priorizar precisión o recall al fijar el umbral de un clasificador?",
    answer:
      "Depende del coste asimétrico de cada error: si un falso negativo sale muy caro (fraude grave o fallo clínico), priorizas recall; si un falso positivo daña mucho al usuario o satura revisiones, priorizas precisión.",
    tip: "Traduce siempre las métricas técnicas a impacto económico o de experiencia de usuario antes de proponer un umbral.",
  },
  {
    id: "ia-overfitting-leakage",
    industry: "inteligencia-artificial",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["inteligencia-artificial"],
    topic: "Entrenamiento",
    question: "¿Qué diferencia hay entre sobreajuste (overfitting) y fuga de datos (data leakage)?",
    answer:
      "El sobreajuste ocurre cuando el modelo memoriza ruido del conjunto de entrenamiento y generaliza mal; la fuga de datos ocurre cuando información del futuro o del conjunto de evaluación entra indebidamente en el entrenamiento, inflando las métricas de forma artificial.",
    tip: "Recuerda que la validación temporal es obligatoria en problemas con series de tiempo o eventos secuenciales.",
  },
  {
    id: "ia-rag-finetuning",
    industry: "inteligencia-artificial",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["inteligencia-artificial"],
    topic: "Arquitectura LLM",
    question:
      "¿Cuándo conviene usar RAG (recuperación aumentada) frente a ajuste fino (fine-tuning)?",
    answer:
      "RAG es preferible cuando el conocimiento cambia con frecuencia, necesitas citar fuentes trazables o controlar permisos por documento. El ajuste fino encaja mejor para adaptar formato, tono, vocabulario específico o reducir latencia en tareas muy acotadas.",
    tip: "Propón empezar por un prompt bien evaluado y RAG sencillo antes de asumir el coste de mantener modelos ajustados.",
  },
  {
    id: "ia-evals",
    industry: "inteligencia-artificial",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["inteligencia-artificial"],
    topic: "Calidad y evaluación",
    question: "¿Cómo evalúas un sistema basado en LLM antes y después de llevarlo a producción?",
    answer:
      "Antes del despliegue usas un conjunto de evaluación curado con casos límite, comprobaciones automáticas y revisión humana; en producción monitorizas calidad percibida, tasa de rechazo, latencia, coste por consulta y fallos de seguridad.",
    tip: "Menciona que revisar manualmente muestras reales de fallos suele revelar mejoras más rápidas que cambiar de modelo.",
  },
  {
    id: "ia-latencia-coste",
    industry: "inteligencia-artificial",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["inteligencia-artificial"],
    topic: "Diseño de sistemas",
    question:
      "¿Qué palancas tienes para reducir latencia y coste en un sistema de IA en producción?",
    answer:
      "Enrutamiento a modelos pequeños en consultas simples, caché semántica o exacta, prompts más concisos, recuperación de contexto más selectiva, procesamiento por lotes en tareas asíncronas y respuestas en streaming para mejorar la latencia percibida.",
    tip: "Distingue entre tiempo hasta el primer token (percepción del usuario) y latencia total de extremo a extremo.",
  },
  {
    id: "ia-data-drift",
    industry: "inteligencia-artificial",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["inteligencia-artificial"],
    topic: "MLOps y monitorización",
    question:
      "¿Qué es la deriva de datos (data drift) y cómo la detectas cuando no tienes etiquetas inmediatas?",
    answer:
      "Ocurre cuando la distribución de las entradas en producción cambia respecto a los datos de entrenamiento. Sin etiquetas inmediatas, se monitorizan distribuciones de variables, tasas de valores nulos, distribución de predicciones y señales indirectas de negocio.",
    tip: "Propón siempre un plan de respaldo (reglas simples o modelo anterior) por si un despliegue se degrada.",
  },

  /* -------------------------------------------------------------- Data science (6) */
  {
    id: "ds-ab-test",
    industry: "data-science",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["data-science"],
    topic: "Experimentación",
    question: "¿Qué elementos mínimos debes definir antes de lanzar un experimento A/B?",
    answer:
      "Una hipótesis clara, una métrica principal, métricas guarda para detectar efectos secundarios, la unidad de aleatorización, el efecto mínimo detectable, el tamaño de muestra y la duración fija para evitar detener el test antes de tiempo.",
    tip: "Señala el riesgo de mirar el p-valor cada día y parar al primer resultado favorable (peeking).",
  },
  {
    id: "ds-causalidad",
    industry: "data-science",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["data-science"],
    topic: "Inferencia causal",
    question: "¿Por qué una correlación fuerte en datos observacionales no prueba causalidad?",
    answer:
      "Porque puede existir una variable confusora que influya en ambas, causalidad inversa o sesgo de autoselección de los usuarios que deciden usar una función o comprar un producto.",
    tip: "Si no es viable un experimento aleatorizado, menciona alternativas como diferencias en diferencias o emparejamiento.",
  },
  {
    id: "ds-sql-ventanas",
    industry: "data-science",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["data-science"],
    topic: "SQL analítico",
    question: "¿Cuándo usas una función de ventana (window function) en lugar de GROUP BY en SQL?",
    answer:
      "GROUP BY colapsa filas en un resumen por grupo; una función de ventana calcula acumulados, rankings o comparaciones con filas anteriores manteniendo el detalle de cada fila original.",
    tip: "Cuidado con el orden lógico de ejecución en SQL: WHERE filtra antes de las ventanas, y para filtrar su resultado usas una CTE o subconsulta.",
  },
  {
    id: "ds-sesgo-seleccion",
    industry: "data-science",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["data-science"],
    topic: "Calidad de datos",
    question: "¿Cómo afecta el sesgo de selección o de supervivencia al análisis de negocio?",
    answer:
      "Si solo analizas a los usuarios activos, a los clientes que completaron un formulario o a las empresas que siguen operando, sobreestimas el rendimiento real e ignoras los motivos por los que el resto abandonó.",
    tip: "Al empezar cualquier análisis de datos, pregunta siempre qué registros faltan en la tabla y por qué.",
  },
  {
    id: "ds-sesgo-varianza",
    industry: "data-science",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["data-science"],
    topic: "Modelización",
    question: "¿Cómo explicas el equilibrio entre sesgo y varianza a alguien no técnico?",
    answer:
      "Un modelo con alto sesgo es demasiado rígido y simplifica en exceso la realidad; uno con alta varianza se adapta tanto a los casos concretos del pasado que cambia bruscamente ante datos nuevos.",
    tip: "Conecta el diagnóstico con la acción: más datos y regularización reducen varianza; mejores variables o modelos más expresivos reducen sesgo.",
  },
  {
    id: "ds-cohortes",
    industry: "data-science",
    industryLabel: FLASHCARD_INDUSTRY_LABELS["data-science"],
    topic: "Métricas de producto",
    question: "¿Por qué un promedio agregado puede ocultar un problema grave de retención?",
    answer:
      "Un crecimiento rápido de altas nuevas o un cambio en la mezcla de canales puede maquillar la media global mientras empeora la retención de las cohortes recientes. Agrupar por fecha de alta y canal muestra la tendencia real.",
    tip: "Siempre que veas una métrica agregada estable, pide desagregarla por cohorte, segmento o canal.",
  },

  /* ------------------------------------------------------------ Emprendimiento (6) */
  {
    id: "emp-ltv-cac",
    industry: "emprendimiento",
    industryLabel: FLASHCARD_INDUSTRY_LABELS.emprendimiento,
    topic: "Economía unitaria",
    question:
      "¿Qué miden la relación LTV/CAC y el payback del CAC, y por qué debes calcular el LTV sobre margen bruto?",
    answer:
      "LTV/CAC compara el valor que aporta un cliente durante su vida con lo que cuesta captarlo; el payback indica cuántos meses tardas en recuperar esa inversión en adquisición. El LTV debe usar margen bruto porque los ingresos brutos no pagan costes variables.",
    tip: "Advierte que en fases muy tempranas el LTV es una estimación frágil y el payback del CAC suele ser una señal más fiable de salud de caja.",
  },
  {
    id: "emp-runway-burn",
    industry: "emprendimiento",
    industryLabel: FLASHCARD_INDUSTRY_LABELS.emprendimiento,
    topic: "Caja y eficiencia",
    question: "¿Qué diferencia hay entre burn bruto, burn neto y runway en una startup?",
    answer:
      "El burn bruto es todo el efectivo que sale cada mes; el burn neto descuenta los cobros mensuales de clientes. El runway son los meses de vida restantes al dividir la caja disponible entre el burn neto mensual.",
    tip: "Recuerda que levantar una ronda lleva meses: la decisión de ajustar costes o captar capital debe tomarse mucho antes de agotar la caja.",
  },
  {
    id: "emp-nrr",
    industry: "emprendimiento",
    industryLabel: FLASHCARD_INDUSTRY_LABELS.emprendimiento,
    topic: "Retención y expansión",
    question:
      "¿Qué significa tener una retención neta de ingresos (NRR) superior al cien por cien?",
    answer:
      "Significa que las ampliaciones de uso o subidas de plan de los clientes existentes superan los ingresos perdidos por bajas y reducciones, de modo que la base actual crece sola aunque no entren clientes nuevos.",
    tip: "Diferencia siempre retención bruta (límite máximo del cien por cien) de retención neta (que incluye expansión).",
  },
  {
    id: "emp-discovery",
    industry: "emprendimiento",
    industryLabel: FLASHCARD_INDUSTRY_LABELS.emprendimiento,
    topic: "Validación",
    question:
      "¿Cómo validas un problema antes de dedicar meses a desarrollar un producto completo?",
    answer:
      "Hablando con clientes potenciales sobre comportamientos pasados concretos en vez de opiniones hipotéticas, observando cómo resuelven hoy el problema y probando compromiso real mediante pilotos, listas con intención o preventas sencillas.",
    tip: "Un cumplido amable no valida demanda; el tiempo, los datos o el presupuesto que el cliente compromete sí son evidencia.",
  },
  {
    id: "emp-cap-table",
    industry: "emprendimiento",
    industryLabel: FLASHCARD_INDUSTRY_LABELS.emprendimiento,
    topic: "Financiación",
    question:
      "¿Qué es la dilución en una ronda de financiación y qué refleja una tabla de capitalización?",
    answer:
      "Al emitir nuevas participaciones para inversores, el porcentaje de propiedad de los socios previos baja aunque el valor total de la compañía pueda subir. La tabla de capitalización (cap table) detalla quién posee cada porcentaje, opciones y derechos preferentes.",
    tip: "Distingue valoración pre-money (antes de que entre el dinero) y post-money (pre-money más la inversión entrante).",
  },
  {
    id: "emp-distribucion",
    industry: "emprendimiento",
    industryLabel: FLASHCARD_INDUSTRY_LABELS.emprendimiento,
    topic: "Estrategia y crecimiento",
    question: "¿Por qué una ventaja en distribución suele pesar tanto como la ventaja de producto?",
    answer:
      "Un buen producto sin un canal repetible y rentable para llegar al cliente no escala. Los canales propios, los efectos de red, las integraciones en el flujo diario y los costes de cambio crean defensibilidad duradera.",
    tip: "Al evaluar una idea de startup, pregunta siempre quién tiene ya la atención del cliente y cómo conseguirás los primeros cien clientes.",
  },
];

const VALID_CARD_IDS = new Set<string>(FLASHCARDS.map((c) => c.id));
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const BOX_INTERVALS_MS: Record<number, number> = {
  1: 0,
  2: 1 * DAY_MS,
  3: 3 * DAY_MS,
  4: 7 * DAY_MS,
  5: 21 * DAY_MS,
};

export const MASTERED_BOX_THRESHOLD = 3;
export const EMPTY_FLASHCARD_STATE: FlashcardState = Object.freeze({});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Parses and sanitizes persisted flashcard progress JSON.
 * Drops unknown card IDs, malformed shapes, and non-finite timestamps.
 */
export function parseFlashcardState(raw: string | null | undefined): FlashcardState {
  if (!raw) return EMPTY_FLASHCARD_STATE;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return EMPTY_FLASHCARD_STATE;
  }
  if (!isRecord(parsed)) return EMPTY_FLASHCARD_STATE;

  const clean: FlashcardState = {};
  for (const [id, entry] of Object.entries(parsed)) {
    if (!VALID_CARD_IDS.has(id) || !isRecord(entry)) continue;
    const box = Number(entry.box);
    const dueAt = Number(entry.dueAt);
    const reviews = Number(entry.reviews);
    const lastRating = entry.lastRating;
    if (
      !Number.isFinite(box) ||
      !Number.isFinite(dueAt) ||
      !Number.isFinite(reviews) ||
      (lastRating !== "again" && lastRating !== "hard" && lastRating !== "good")
    ) {
      continue;
    }
    clean[id] = {
      box: Math.min(5, Math.max(1, Math.round(box))),
      dueAt: Math.max(0, Math.round(dueAt)),
      reviews: Math.max(1, Math.floor(reviews)),
      lastRating,
    };
  }
  return clean;
}

/** Pure Leitner state transition for one card rating. */
export function applyCardRating(
  state: FlashcardState,
  id: string,
  rating: FlashcardRating,
  nowMs: number = Date.now(),
): FlashcardState {
  if (!VALID_CARD_IDS.has(id)) return state;
  const prev = state[id];
  const reviews = (prev?.reviews ?? 0) + 1;

  let nextBox: number;
  let delayMs: number;

  if (rating === "again") {
    nextBox = 1;
    delayMs = 0;
  } else if (rating === "hard") {
    if (!prev || prev.box <= 1) {
      nextBox = 1;
      delayMs = 12 * HOUR_MS;
    } else if (prev.box === 2) {
      nextBox = 2;
      delayMs = BOX_INTERVALS_MS[2]!;
    } else {
      nextBox = Math.max(2, prev.box - 1);
      delayMs = BOX_INTERVALS_MS[nextBox]!;
    }
  } else {
    // "good"
    if (!prev) {
      // First-try mastery places the card in box 3 (3 days) so mastery count reflects progress immediately.
      nextBox = 3;
    } else {
      nextBox = Math.min(5, prev.box + 1);
    }
    delayMs = BOX_INTERVALS_MS[nextBox]!;
  }

  return {
    ...state,
    [id]: {
      box: nextBox,
      dueAt: Math.round(nowMs + delayMs),
      reviews,
      lastRating: rating,
    },
  };
}

/** Counts cards currently mastered (Leitner box >= 3). */
export function countMastered(state: FlashcardState): number {
  let count = 0;
  for (const [id, progress] of Object.entries(state)) {
    if (VALID_CARD_IDS.has(id) && progress.box >= MASTERED_BOX_THRESHOLD) {
      count += 1;
    }
  }
  return count;
}

/**
 * Builds the ordered study queue for the selected industry and optional due-only filter.
 * Priority: due cards (lowest box / earliest dueAt first), then unseen cards, then upcoming cards.
 */
export function nextCardQueue(
  cards: readonly Flashcard[],
  state: FlashcardState,
  filter: FlashcardQueueFilter,
  nowMs: number = Date.now(),
): Flashcard[] {
  const industry: FlashcardFilter = typeof filter === "string" ? filter : filter.industry;
  const dueOnly = typeof filter === "string" ? false : Boolean(filter.dueOnly);

  const matching =
    industry === "todos" ? [...cards] : cards.filter((card) => card.industry === industry);

  const filtered = dueOnly
    ? matching.filter((card) => {
        const progress = state[card.id];
        return !progress || progress.dueAt <= nowMs;
      })
    : matching;

  const indexById = new Map(cards.map((card, index) => [card.id, index]));

  return filtered.sort((a, b) => {
    const pa = state[a.id];
    const pb = state[b.id];
    const rank = (p: FlashcardProgress | undefined): number => {
      if (!p) return 1; // unseen
      if (p.dueAt <= nowMs) return 0; // due now
      return 2; // scheduled in the future
    };

    const ra = rank(pa);
    const rb = rank(pb);
    if (ra !== rb) return ra - rb;

    if (pa && pb) {
      if (pa.box !== pb.box) return pa.box - pb.box;
      if (pa.dueAt !== pb.dueAt) return pa.dueAt - pb.dueAt;
    }

    return (indexById.get(a.id) ?? 0) - (indexById.get(b.id) ?? 0);
  });
}

/* ----------------------------------------------------- browser-local store */

let cachedRaw: string | null = null;
let cachedState: FlashcardState = EMPTY_FLASHCARD_STATE;

function readRawStorage(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(FLASHCARDS_KEY);
  } catch {
    return null;
  }
}

function emitChange(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(FLASHCARDS_EVENT));
  } catch {
    // Ignore environments without CustomEvent support.
  }
}

export function getFlashcardsServerSnapshot(): FlashcardState {
  return EMPTY_FLASHCARD_STATE;
}

export function getFlashcardsSnapshot(): FlashcardState {
  if (typeof window === "undefined") return EMPTY_FLASHCARD_STATE;
  const raw = readRawStorage();
  if (raw === cachedRaw) return cachedState;
  cachedRaw = raw;
  cachedState = parseFlashcardState(raw);
  return cachedState;
}

export function subscribeFlashcards(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === FLASHCARDS_KEY) {
      listener();
    }
  };
  const onCustom = () => listener();

  window.addEventListener("storage", onStorage);
  window.addEventListener(FLASHCARDS_EVENT, onCustom);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(FLASHCARDS_EVENT, onCustom);
  };
}

/**
 * Rates a card, persists updated Leitner state to localStorage, and notifies subscribers.
 * Safe in SSR and private-browsing environments where localStorage throws.
 */
export function rateCard(
  id: string,
  rating: FlashcardRating,
  nowMs: number = Date.now(),
): FlashcardState {
  const current = getFlashcardsSnapshot();
  const next = applyCardRating(current, id, rating, nowMs);

  if (typeof window !== "undefined") {
    const serialized = JSON.stringify(next);
    try {
      window.localStorage.setItem(FLASHCARDS_KEY, serialized);
      cachedRaw = serialized;
      cachedState = next;
    } catch {
      cachedRaw = null;
      cachedState = next;
    }
    recordStudyActivity();
    emitChange();
  }

  return next;
}

/** Clears all stored flashcard progress and notifies subscribers. */
export function resetFlashcards(): void {
  cachedRaw = null;
  cachedState = EMPTY_FLASHCARD_STATE;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(FLASHCARDS_KEY);
  } catch {
    // Ignore blocked storage in private browsing.
  }
  emitChange();
}
