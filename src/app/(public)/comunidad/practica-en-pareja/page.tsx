import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import { ROUTES } from "@/components/ui";

export const metadata: Metadata = {
  title: "Práctica en pareja",
  description: "Encuentra a otra persona para simular entrevistas. Solo para mayores de 18 años.",
};

const CRUMBS = [
  { href: ROUTES.home, label: "Inicio" },
  { href: ROUTES.community, label: "Comunidad" },
  { href: ROUTES.peerPractice, label: "Práctica en pareja" },
];

const SECTIONS = [
  {
    title: "Solo mayores de 18",
    text: "Hace falta tener 18 años y declararlo de forma expresa. No se piden documentos de identidad.",
  },
  {
    title: "Perfil y franjas",
    text: "Eliges industria, tipo de prueba y las franjas en las que puedes practicar.",
  },
  {
    title: "Emparejamiento",
    text: "Se te propone una pareja con objetivos y horarios parecidos, y decides si aceptas.",
  },
  {
    title: "Cómo practicar",
    text: "Una pauta para turnarse como entrevistador y candidato, con la rúbrica del banco de preguntas.",
  },
];

const LINKS = [
  {
    href: ROUTES.questionBank,
    label: "Banco de preguntas",
    text: "Preguntas tipo y una rúbrica imprimible.",
  },
  {
    href: ROUTES.practiceAi,
    label: "Práctica con IA",
    text: "Ensaya ya, sin esperar a una pareja.",
  },
];

export default function Page() {
  return (
    <OutlinePage
      crumbs={CRUMBS}
      eyebrow="Comunidad"
      scene="practice"
      title="Práctica en pareja (18+)"
      lead="Simula entrevistas con otra persona que también se prepara. Solo para mayores de 18 años."
      sections={SECTIONS}
      links={LINKS}
    />
  );
}
