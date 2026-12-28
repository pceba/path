import type { Feedback } from "./feedback";
import type { ModeId } from "./modes";

/**
 * Sample rubric feedback shown on demand in the setup screen before the user adds an API key.
 * All scores and comments are fictional examples aligned with each mode's four rubric criteria.
 */
export const DEMO_FEEDBACK: Record<ModeId, Feedback> = {
  consultoria: {
    summary:
      "Buen arranque estructurado y foco rápido en el objetivo. El margen de mejora está en cuantificar pronto el impacto y cerrar con una recomendación más contundente.",
    criteria: [
      {
        id: "estructura",
        label: "Estructura",
        score: 4,
        comment:
          "Has aclarado el objetivo y separado ingresos y costes con ramas limpias antes de pedir datos.",
      },
      {
        id: "calculo",
        label: "Cálculo",
        score: 3,
        comment:
          "El cálculo fue correcto, pero faltó comprobar el orden de magnitud al estimar el impacto anual.",
      },
      {
        id: "sintesis",
        label: "Síntesis",
        score: 3,
        comment:
          "Respondiste a la pregunta final, aunque conviene abrir directamente con la recomendación y dos riesgos.",
      },
      {
        id: "comunicacion",
        label: "Comunicación",
        score: 4,
        comment: "Tono claro, breve y bien adaptado a cada pista nueva del entrevistador.",
      },
    ],
    nextSteps: [
      "Practica un cierre de 30 segundos: recomendación primero, dos cifras de apoyo y un riesgo principal.",
      "Antes de dividir un problema de costes, separa explícitamente fijos y variables.",
    ],
  },
  mercado: {
    summary:
      "Delimitación clara desde el inicio y supuestos razonables. Conviene añadir una comprobación rápida por oferta para validar el orden de magnitud.",
    criteria: [
      {
        id: "estructura",
        label: "Estructura",
        score: 4,
        comment: "Definiste bien unidades anuales y clientes particulares sin mezclar segmentos.",
      },
      {
        id: "supuestos",
        label: "Supuestos",
        score: 4,
        comment: "Explicaste cada supuesto en voz alta con redondeos limpios y criterio.",
      },
      {
        id: "calculo",
        label: "Cálculo",
        score: 3,
        comment:
          "Operaciones ordenadas, aunque dudaste un paso al pasar de hogares a compras anuales.",
      },
      {
        id: "contraste",
        label: "Contraste",
        score: 2,
        comment: "Faltó contrastar el resultado final por tiendas o por tasa de renovación.",
      },
    ],
    nextSteps: [
      "Reserva siempre los últimos 20 segundos para comprobar el resultado desde el lado de la oferta.",
      "Redondea los porcentajes intermedios a fracciones fáciles (1/4, 1/5, 1/8) para ganar velocidad.",
    ],
  },
  rentabilidad: {
    summary:
      "Buen árbol inicial para separar ingresos y costes. Dar un paso antes de formular la hipótesis principal acelerará el diagnóstico.",
    criteria: [
      {
        id: "diagnostico",
        label: "Diagnóstico",
        score: 4,
        comment: "Bajaste de beneficio a socios por cuota y a costes fijos frente a variables.",
      },
      {
        id: "hipotesis",
        label: "Hipótesis",
        score: 3,
        comment:
          "Priorizaste los costes al ver la subida del 12 %, pero faltó decir qué dato la descartaría.",
      },
      {
        id: "calculo",
        label: "Cálculo",
        score: 4,
        comment: "Cuantificaste bien la brecha entre la caída de ingresos y el alza de costes.",
      },
      {
        id: "recomendacion",
        label: "Recomendación",
        score: 3,
        comment: "Las medidas eran sensatas; faltó ordenarlas por impacto económico y plazo.",
      },
    ],
    nextSteps: [
      "En cada giro del caso, declara una hipótesis concreta y el único dato que necesitas para probarla.",
      "Cierra separando acciones de impacto en 3 meses frente a cambios estructurales.",
    ],
  },
  fusiones: {
    summary:
      "Buena separación entre lógica estratégica y riesgos de integración. Falta aterrizar un rango de precio máximo ligado a sinergias netas.",
    criteria: [
      {
        id: "logica",
        label: "Lógica estratégica",
        score: 4,
        comment:
          "Justificaste bien comprar frente a construir y distinguiste sinergias operativas.",
      },
      {
        id: "valoracion",
        label: "Valoración",
        score: 3,
        comment:
          "Elegiste bien un múltiplo operativo, pero faltó pasar del rango al precio máximo.",
      },
      {
        id: "riesgos",
        label: "Riesgos e integración",
        score: 4,
        comment: "Detectaste pronto la concentración de clientes y el riesgo logístico.",
      },
      {
        id: "recomendacion",
        label: "Recomendación",
        score: 3,
        comment: "Decisión clara, pero conviene añadir las dos condiciones clave para firmar.",
      },
    ],
    nextSteps: [
      "Practica resumir la valoración en tres líneas: base, sinergias descontadas y precio tope.",
      "Menciona siempre costes únicos de integración antes de sumar sinergias.",
    ],
  },
  legal: {
    summary:
      "Enfoque muy comercial y bien priorizado: protegiste primero la continuidad de los ingresos y después acotaste el riesgo económico en el contrato.",
    criteria: [
      {
        id: "encuadre",
        label: "Encuadre jurídico",
        score: 4,
        comment:
          "Tradujiste los dos hallazgos de due diligence a su impacto real en el valor de la compra.",
      },
      {
        id: "priorizacion",
        label: "Priorización de riesgos",
        score: 5,
        comment:
          "Separaste con claridad el riesgo crítico de cambio de control del pasivo cuantificado.",
      },
      {
        id: "remedios",
        label: "Remedios contractuales",
        score: 4,
        comment: "Propusiste condición suspensiva, indemnidad específica y retención en escrow.",
      },
      {
        id: "recomendacion",
        label: "Recomendación ejecutiva",
        score: 3,
        comment:
          "Faltó señalar qué posición de respaldo tomar si un cliente tarda en firmar la renuncia.",
      },
    ],
    nextSteps: [
      "Añade siempre un plan B de negociación (por ejemplo ajuste de precio o plazo límite de cierre).",
      "Recuerda explicar en una frase por qué una indemnidad específica evita las franquicias y techos generales.",
    ],
  },
  startup: {
    summary:
      "Muy buen instinto de caja: frenaste adquisición ineficiente antes de escalar pérdidas y segmentaste la retención para encontrar el núcleo rentable.",
    criteria: [
      {
        id: "foco",
        label: "Foco e hipótesis",
        score: 4,
        comment:
          "Identificaste rápido que el problema central era retención y no volumen de captación.",
      },
      {
        id: "metricas",
        label: "Economía unitaria",
        score: 4,
        comment: "Conectaste margen bruto, payback del CAC y meses de runway con criterio.",
      },
      {
        id: "distribucion",
        label: "Producto y distribución",
        score: 3,
        comment:
          "Buen giro hacia empresas medianas; faltó concretar qué canal comercial usarías ahí.",
      },
      {
        id: "priorizacion",
        label: "Plan y priorización",
        score: 4,
        comment: "Plan de 90 días realista, con renuncias explícitas para proteger la caja.",
      },
    ],
    nextSteps: [
      "Especifica qué métrica exacta (por ejemplo retención al mes 3 o payback) decidiría si vuelves a escalar gasto.",
      "Calcula cuántos meses extra de runway ganas al pausar el canal con peor retorno.",
    ],
  },
  tecnicas: {
    summary:
      "Base contable sólida al conectar balance y cuenta de resultados. Faltó completar el efecto fiscal en el flujo de caja sin necesidad de pista.",
    criteria: [
      {
        id: "precision",
        label: "Precisión técnica",
        score: 4,
        comment:
          "Registraste correctamente la salida de caja inicial y la amortización en balance.",
      },
      {
        id: "razonamiento",
        label: "Razonamiento",
        score: 4,
        comment: "Explicaste paso a paso por qué la amortización no implica salida de efectivo.",
      },
      {
        id: "claridad",
        label: "Claridad",
        score: 4,
        comment: "Respuestas directas y ordenadas sin jerga innecesaria.",
      },
      {
        id: "honestidad",
        label: "Honestidad",
        score: 3,
        comment:
          "Cuando dudaste en el efecto impositivo, mejor declararlo y deducirlo desde el beneficio neto.",
      },
    ],
    nextSteps: [
      "Recorre siempre los tres estados en el mismo orden incluyendo el tipo impositivo supuesto.",
      "Repasa el puente de valor de empresa a valor del capital con un ejemplo numérico sencillo.",
    ],
  },
  iadatos: {
    summary:
      "Criterio técnico muy bien aterrizado en coste económico y riesgos de validación. Faltó detallar qué monitorizarías una vez desplegado el modelo.",
    criteria: [
      {
        id: "rigor",
        label: "Rigor estadístico y ML",
        score: 5,
        comment: "Detectaste de inmediato fuga de datos y la necesidad de validación temporal.",
      },
      {
        id: "diseno",
        label: "Diseño de sistema",
        score: 3,
        comment:
          "Buen encuadre offline; conviene añadir monitorización de deriva y plan de respaldo.",
      },
      {
        id: "negocio",
        label: "Criterio de negocio",
        score: 5,
        comment:
          "Tradujiste el umbral directamente al coste total esperado de fraudes y revisiones.",
      },
      {
        id: "comunicacion",
        label: "Claridad y honestidad",
        score: 4,
        comment:
          "Explicación clara, concisa y fácil de seguir para perfiles técnicos y de negocio.",
      },
    ],
    nextSteps: [
      "Incluye siempre dos señales de producción (latencia, tasa de alertas o deriva de variables) al cerrar un diseño.",
      "Practica explicar cuándo basta una regla simple o RAG antes de proponer modelos más complejos.",
    ],
  },
  comportamiento: {
    summary:
      "Historia creíble con buena acción propia en el conflicto. Falta cerrar con un resultado concreto y un aprendizaje que conecte con el puesto.",
    criteria: [
      {
        id: "situacion",
        label: "Situación y tarea",
        score: 4,
        comment: "Contexto breve y claro, sin perder tiempo en detalles secundarios.",
      },
      {
        id: "accion",
        label: "Acción propia",
        score: 4,
        comment: "Se entiende bien qué propusiste tú en concreto para desbloquear al equipo.",
      },
      {
        id: "resultado",
        label: "Resultado",
        score: 2,
        comment:
          "Faltó cuantificar cómo terminó la entrega y si el acuerdo se mantuvo hasta el final.",
      },
      {
        id: "reflexion",
        label: "Reflexión",
        score: 3,
        comment: "Conviene explicar qué harías distinto antes de que estalle el desacuerdo.",
      },
    ],
    nextSteps: [
      "Termina cada historia STAR con una frase concreta de resultado y otra de aprendizaje real.",
      "Prepara cuatro historias versátiles (conflicto, fracaso, liderazgo e iniciativa) de menos de 90 segundos.",
    ],
  },
};
