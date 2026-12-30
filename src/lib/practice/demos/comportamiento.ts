import type { ChatMessage } from "../../byok/types";

export const DEMO_MESSAGES: ChatMessage[] = [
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
];
