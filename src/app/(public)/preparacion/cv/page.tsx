import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import { ROUTES } from "@/components/ui";

export const metadata: Metadata = {
  title: "CV y carta",
  description:
    "Guía para tu CV y tu carta de presentación, reglas por sector y plantillas, con la revisión del CV con IA.",
};

const CRUMBS = [
  { href: ROUTES.home, label: "Inicio" },
  { href: ROUTES.prep, label: "Preparación" },
  { href: ROUTES.cvBlock, label: "CV y carta" },
];

const SECTIONS = [
  {
    title: "Guía de CV y carta",
    text: "Qué incluir, en qué orden y qué dejar fuera, con ejemplos antes y después.",
  },
  {
    title: "Reglas por sector",
    text: "Lo que cambia entre consultoría, banca de inversión, Big Law, private equity, data science e inteligencia artificial.",
  },
  {
    title: "Plantillas",
    text: "Modelos de CV y de carta que un sistema de filtrado automático lee sin problemas, para descargar y editar.",
  },
  {
    title: "Revisar CV",
    text: "La revisión sección a sección con tu propia clave de IA, como último paso antes de enviar.",
  },
];

const LINKS = [
  {
    href: ROUTES.cvReview,
    label: "Revisar CV",
    text: "Feedback de tu CV sección a sección, con tu clave. Ves antes qué texto sale.",
  },
  {
    href: ROUTES.fit,
    label: "Encaje",
    text: "Tu CV frente a las seis industrias, en tu navegador.",
  },
];

export default function Page() {
  return (
    <OutlinePage
      crumbs={CRUMBS}
      eyebrow="Preparación"
      title="Prepara tu CV y carta"
      lead="Todo lo que necesitas para el primer filtro de casi cualquier proceso: qué contar en tu CV y en tu carta, y cómo adaptarlo a cada sector."
      sections={SECTIONS}
      links={LINKS}
    />
  );
}
