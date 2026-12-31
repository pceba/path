import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import { ROUTES } from "@/components/ui/site-data";

export const metadata: Metadata = {
  title: "Universidades",
  description: "Clubes, comunidades y eventos de tu universidad, en una sola vista.",
};

const SECTIONS = [
  {
    title: "Todas las universidades",
    text: "La lista incluye todas las universidades del registro oficial, por orden alfabético y sin clasificaciones.",
  },
  {
    title: "Una página por universidad",
    text: "Clubes, comunidades abiertas y eventos próximos de esa universidad y de su ciudad.",
  },
  {
    title: "Buscar",
    text: "Por nombre de universidad o por ciudad.",
  },
];

export default function Page() {
  return (
    <OutlinePage
      trail={[{ href: ROUTES.community, label: "Comunidad" }]}
      scene="university"
      title="Tu universidad y entorno"
      lead="Busca tu universidad y mira en una sola página los clubes, las comunidades abiertas y los eventos de tu entorno."
      sections={SECTIONS}
    />
  );
}
