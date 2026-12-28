import type { ChatMessage } from "../byok";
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
