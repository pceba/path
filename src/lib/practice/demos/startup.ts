import type { ChatMessage } from "../../byok/types";

export const DEMO_MESSAGES: ChatMessage[] = [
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
];
