import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import { ROUTES } from "@/components/ui/site-data";

export const metadata: Metadata = {
  title: "Práctica en pareja",
  description: "Encuentra a otra persona para simular entrevistas. Solo para mayores de 18 años.",
};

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

export default function Page() {
  return (
    <OutlinePage
      trail={[{ href: ROUTES.community, label: "Comunidad" }]}
      scene="practice"
      title="Práctica en pareja (18+)"
      lead="Simula entrevistas con otra persona que también se prepara. Solo para mayores de 18 años."
      sections={SECTIONS}
    />
  );
}
