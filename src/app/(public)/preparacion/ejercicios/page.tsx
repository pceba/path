import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import { ROUTES } from "@/components/ui";

export const metadata: Metadata = {
  title: "Ejercicios sin IA",
  description: "Ejercicios interactivos para practicar sin cuenta y sin clave, uno por industria.",
};

const CRUMBS = [
  { href: ROUTES.home, label: "Inicio" },
  { href: ROUTES.prep, label: "Preparación" },
  { href: ROUTES.exercises, label: "Ejercicios" },
];

const SECTIONS = [
  {
    title: "Un ejercicio por industria",
    text: "El índice de los seis ejercicios, cada uno enlazado desde la guía de su industria.",
  },
  {
    title: "Sin cuenta y sin clave",
    text: "Todo se hace en tu navegador: no hay registro ni se envía nada a ningún proveedor.",
  },
  {
    title: "Solución paso a paso",
    text: "Cada ejercicio termina con una resolución comentada para comparar con tu razonamiento.",
  },
];

const LINKS = [
  {
    href: ROUTES.consulting,
    label: "Consultoría",
    text: "La guía de la industria que ya tiene un caso práctico guiado.",
  },
  {
    href: ROUTES.industries,
    label: "Industrias",
    text: "Las seis industrias y sus guías.",
  },
];

export default function Page() {
  return (
    <OutlinePage
      crumbs={CRUMBS}
      eyebrow="Preparación"
      title="Ejercicios prácticos sin IA"
      lead="Practica con ejercicios guiados que funcionan sin cuenta y sin clave de IA. Cada industria tiene el suyo."
      sections={SECTIONS}
      links={LINKS}
    />
  );
}
