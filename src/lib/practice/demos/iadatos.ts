import type { ChatMessage } from "../../byok/types";

export const DEMO_MESSAGES: ChatMessage[] = [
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
];
