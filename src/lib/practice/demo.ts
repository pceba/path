import type { ChatMessage } from "../byok";
import type { Feedback } from "./feedback";
import type { ModeId } from "./modes";

/** Demo transcripts shown when there is no key. Invented on purpose: made-up companies and numbers. */
export const DEMO: Record<ModeId, ChatMessage[]> = {
  consultoria: [
    {
      role: "assistant",
      content:
        "Caso ficticio: una cadena de panaderías de barrio con 40 tiendas en Andalucía ha visto caer su beneficio un 15 % en dos años. El dueño te pide ayuda. Antes de nada: ¿qué preguntas me harías y cómo ordenarías el problema?",
    },
    {
      role: "user",
      content:
        "Primero querría saber si el objetivo es recuperar el beneficio anterior y en qué plazo. Dividiría el beneficio en ingresos y costes, y los ingresos en clientes por tienda por ticket medio.",
    },
    {
      role: "assistant",
      content:
        "Buen arranque: has fijado el objetivo y has abierto dos ramas. Te doy datos inventados: los clientes por tienda bajan un 10 % y el ticket medio sube un 2 %. ¿Qué te dice eso y qué mirarías después?",
    },
  ],
  mercado: [
    {
      role: "assistant",
      content:
        "Caso ficticio: ¿cuántas bicicletas eléctricas se venden al año en una ciudad española de un millón de habitantes? Antes de calcular: ¿qué quieres medir exactamente y cómo lo descompondrías?",
    },
    {
      role: "user",
      content:
        "Mediría unidades vendidas en un año, solo a particulares. Partiría de la población, la dividiría por hogares y estimaría qué parte compra una bicicleta eléctrica cada año.",
    },
    {
      role: "assistant",
      content:
        "Buena delimitación. Dime tu primer supuesto: ¿cuántas personas por hogar y qué porcentaje de hogares compraría una al año? Di el número en voz alta y por qué lo eliges.",
    },
  ],
  rentabilidad: [
    {
      role: "assistant",
      content:
        "Caso ficticio: una cadena de gimnasios de barrio ha pasado de ganar 4 millones a ganar 2,5 en tres años. La dirección no sabe por qué. ¿Cómo ordenarías el problema antes de pedir datos?",
    },
    {
      role: "user",
      content:
        "Separaría ingresos y costes. En ingresos miraría socios por precio medio; en costes, fijos como alquiler y personal frente a variables.",
    },
    {
      role: "assistant",
      content:
        "Bien, ya tienes dos ramas. Dato inventado: los ingresos han bajado un 8 % y los costes han subido un 12 %. ¿Dónde mirarías primero y qué hipótesis tienes?",
    },
  ],
  fusiones: [
    {
      role: "assistant",
      content:
        "Caso ficticio: una distribuidora de alimentación regional quiere comprar una cadena de tiendas online más pequeña, también inventada. Te piden opinión. ¿Por qué podría tener sentido comprar y no crecer por su cuenta?",
    },
    {
      role: "user",
      content:
        "Compraría para ganar clientes y capacidad de venta online ya hechos, y podría compartir logística. Pero comprobaría que la tienda online no dependa de pocos clientes.",
    },
    {
      role: "assistant",
      content:
        "Has separado sinergias y riesgo, buen reflejo. Ahora una valoración sencilla: si te digo que la tienda tiene un resultado operativo ficticio de 5 millones, ¿qué método usarías y qué rango te parecería razonable?",
    },
  ],
  legal: [
    {
      role: "assistant",
      content:
        "Caso ficticio: asesoras al comprador de una empresa industrial española valorada en 30 millones. En la due diligence legal aparecen dos hallazgos: tres contratos que suman el 40 % de las ventas tienen cláusula de cambio de control y existe una contingencia laboral estimada en 1,5 millones. ¿Cómo ordenarías los riesgos y qué plantearías primero al cliente?",
    },
    {
      role: "user",
      content:
        "Separaría el riesgo comercial del riesgo económico ya cuantificado. El cambio de control es prioritario porque sin esos tres contratos cae el valor del negocio; pediría el consentimiento de esos clientes como condición suspensiva antes del cierre.",
    },
    {
      role: "assistant",
      content:
        "Buen foco en proteger el negocio antes de cerrar. ¿Y cómo cubrirías en el contrato la contingencia laboral de 1,5 millones si el vendedor se niega a bajar el precio?",
    },
    {
      role: "user",
      content:
        "Incluiría una indemnidad específica desde el primer euro fuera de los límites generales de las manifestaciones y garantías, respaldada por una retención en escrow hasta que prescriba o se resuelva el procedimiento.",
    },
  ],
  startup: [
    {
      role: "assistant",
      content:
        "Caso ficticio: te incorporas a una startup B2B de software con 12 meses de runway y 60.000 euros de ingresos mensuales recurrentes. Crece bien en captación de pymes, pero la retención a seis meses es del 65 % y el payback del CAC sube a 16 meses. ¿Qué problema atacarías primero y qué datos pedirías?",
    },
    {
      role: "user",
      content:
        "Frenaría el gasto de adquisición de pago antes de seguir metiendo clientes que se van pronto. Pediría el margen bruto real, la retención desagregada por canal y por tamaño de cliente para ver si algún segmento sí retiene bien.",
    },
    {
      role: "assistant",
      content:
        "Buen criterio de caja. Dato ficticio: en empresas medianas la retención a seis meses es del 92 % con un payback de 8 meses, mientras que las microempresas explican casi toda la baja. ¿Qué plan de 90 días propondrías?",
    },
    {
      role: "user",
      content:
        "Reasignaría el presupuesto comercial a empresas medianas, pausaría las campañas de peor payback para alargar el runway y entrevistaría a veinte cuentas perdidas para corregir la activación inicial.",
    },
  ],
  tecnicas: [
    {
      role: "assistant",
      content:
        "Empezamos por contabilidad. Una empresa compra una máquina por 100 al contado y la amortiza en 5 años. ¿Cómo afecta al balance y a la cuenta de resultados en el primer año?",
    },
    {
      role: "user",
      content:
        "En el balance, la caja baja 100 y el inmovilizado sube 100. Al amortizar 20, el inmovilizado baja a 80 y el resultado baja 20 antes de impuestos.",
    },
    {
      role: "assistant",
      content:
        "Correcto. Ahora una vuelta más: ¿cómo aparece ese gasto de 20 en el flujo de caja y por qué no sale caja en ese ajuste?",
    },
  ],
  iadatos: [
    {
      role: "assistant",
      content:
        "Escenario ficticio: un comercio online quiere desplegar un modelo para detectar pedidos fraudulentos. Cada fraude sin detectar cuesta 400 euros y revisar una alerta manualmente cuesta 15 euros. ¿Qué métrica priorizarías al fijar el umbral y por qué?",
    },
    {
      role: "user",
      content:
        "No miraría precisión ni recall por separado, sino el coste económico total esperado: fraude escapado más coste de revisión manual. Como el falso negativo es mucho más caro que la revisión, buscaría un recall alto sin saturar al equipo.",
    },
    {
      role: "assistant",
      content:
        "Muy buen enfoque de negocio. Ahora sube un paso: el modelo saca resultados brillantes en validación aleatoria, pero en producción falla mucho. ¿Qué dos fallos de validación revisarías primero?",
    },
    {
      role: "user",
      content:
        "Revisaría si hubo fuga de datos con variables que solo se conocen tras confirmarse el fraude, y cambiaría la validación aleatoria por una partición temporal para evitar entrenar con patrones futuros.",
    },
  ],
  comportamiento: [
    {
      role: "assistant",
      content:
        "Cuéntame una situación en la que tuviste un desacuerdo serio en un trabajo en grupo. Intenta ordenarla: situación, tarea, qué hiciste tú y cómo acabó.",
    },
    {
      role: "user",
      content:
        "En un trabajo de Finanzas, dos compañeros querían repartir el trabajo de forma distinta y no avanzábamos. Yo propuse reunirnos 20 minutos y apuntar quién hacía qué.",
    },
    {
      role: "assistant",
      content:
        "Vas bien con la situación y tu acción. Falta el resultado: ¿cómo acabó el reparto y qué nota o resultado tuvo el trabajo? ¿Qué harías distinto?",
    },
  ],
};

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
