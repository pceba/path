import type { ChatMessage } from "../../byok/types";

export const DEMO_MESSAGES: ChatMessage[] = [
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
];
