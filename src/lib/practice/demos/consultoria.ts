import type { ChatMessage } from "../../byok/types";

export const DEMO_MESSAGES: ChatMessage[] = [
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
];
