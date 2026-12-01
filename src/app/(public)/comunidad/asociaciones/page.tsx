import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import { ROUTES } from "@/components/ui";

export const metadata: Metadata = {
  title: "Asociaciones y comunidades",
  description:
    "Directorio de clubes universitarios y comunidades abiertas en torno a las seis industrias.",
};

const CRUMBS = [
  { href: ROUTES.home, label: "Inicio" },
  { href: ROUTES.community, label: "Comunidad" },
  { href: ROUTES.associations, label: "Asociaciones" },
];

const SECTIONS = [
  {
    title: "Clubes universitarios",
    text: "Asociaciones de estudiantes, con enlace a su web o a su perfil oficial.",
  },
  {
    title: "Comunidades abiertas",
    text: "Grupos y comunidades a los que puede unirse cualquier persona, sea cual sea su universidad.",
  },
  {
    title: "Cómo se incluye una entrada",
    text: "Cada entrada se comprueba con una fuente oficial antes de publicarse.",
  },
  {
    title: "Proponer una asociación",
    text: "Cualquier persona puede proponer un club o una comunidad nuevos.",
  },
];

const LINKS = [
  {
    href: ROUTES.contribute,
    label: "Contribuir",
    text: "Propón un club, una comunidad o una fuente.",
  },
  {
    href: ROUTES.universities,
    label: "Universidades",
    text: "Los clubes y eventos de cada universidad.",
  },
];

export default function Page() {
  return (
    <OutlinePage
      crumbs={CRUMBS}
      eyebrow="Comunidad"
      title="Asociaciones y comunidades"
      lead="Un directorio de clubes universitarios y comunidades abiertas relacionados con las seis industrias."
      sections={SECTIONS}
      links={LINKS}
    />
  );
}
