import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import { ButtonLink } from "@/components/ui/Button";
import { ROUTES } from "@/components/ui/site-data";

export const metadata: Metadata = {
  title: "Práctica en pareja",
  description: "Simulacros de entrevista con otra persona. Solo para mayores de 18 años.",
  robots: { index: false, follow: true },
};

const SECTIONS = [
  {
    title: "Solo mayores de 18",
    text: "Hará falta tener 18 años y declararlo de forma expresa. No se pedirán documentos de identidad.",
  },
  {
    title: "Perfil y franjas",
    text: "Elegirás industria, tipo de prueba y las franjas en las que puedes practicar.",
  },
  {
    title: "Emparejamiento",
    text: "Se te propondrá una pareja con objetivos y horarios parecidos, y decidirás si aceptas.",
  },
  {
    title: "Cómo practicar",
    text: "Incluirá una pauta para turnarse como entrevistador y candidato, con la rúbrica del banco de preguntas.",
  },
];

export default function Page() {
  return (
    <OutlinePage
      trail={[{ href: ROUTES.community, label: "Comunidad" }]}
      title="Práctica en pareja (18+)"
      lead="Aquí podrás simular entrevistas con otra persona que también se prepara. Solo para mayores de 18 años."
      statusNotice="Esta sección está en construcción. El emparejamiento entre estudiantes todavía no está activo; mientras tanto puedes practicar entrevistas con IA o repasar el banco de preguntas."
      actions={
        <>
          <ButtonLink href={ROUTES.practiceAi} variant="primary">
            Practicar con IA
          </ButtonLink>
          <ButtonLink href={ROUTES.questionBank} variant="secondary">
            Ver banco de preguntas
          </ButtonLink>
        </>
      }
      sections={SECTIONS}
    />
  );
}
