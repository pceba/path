import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import { ROUTES } from "@/components/ui";

export const metadata: Metadata = {
  title: "Eventos",
  description:
    "Ferias de empleo, open days y hackathons de fuentes oficiales, por ciudad y formato.",
};

const CRUMBS = [
  { href: ROUTES.home, label: "Inicio" },
  { href: ROUTES.events, label: "Eventos" },
];

const SECTIONS = [
  {
    title: "Ferias y open days",
    text: "Los eventos de empresas y universidades, tal como los publica quien los organiza.",
  },
  {
    title: "Hackathons",
    text: "Competiciones y maratones de programación abiertas a estudiantes.",
  },
  {
    title: "Filtros",
    text: "Por ciudad, formato (presencial o en línea) e industria.",
  },
  {
    title: "Fuente de cada evento",
    text: "Cada evento enlaza a la página oficial del organizador, con las fechas exactamente como las publica.",
  },
];

const LINKS = [
  {
    href: ROUTES.calendar,
    label: "Calendario",
    text: "Cuándo abre cada programa, con enlace a la web oficial.",
  },
  {
    href: ROUTES.offers,
    label: "Ofertas",
    text: "Prácticas y puestos junior con enlace al anuncio original.",
  },
];

export default function Page() {
  return (
    <OutlinePage
      crumbs={CRUMBS}
      eyebrow="Oportunidades"
      title="Eventos, open days y hackathons"
      lead="Ferias de empleo, jornadas de puertas abiertas y hackathons, siempre con el enlace a la web de quien los organiza."
      sections={SECTIONS}
      links={LINKS}
    />
  );
}
