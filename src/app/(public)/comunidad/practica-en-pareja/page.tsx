import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import outlineStyles from "@/components/outline/outline.module.css";
import { ButtonLink, Callout, ROUTES } from "@/components/ui";

export const metadata: Metadata = {
  title: "Práctica en pareja",
  description: "Encuentra a otra persona para simular entrevistas. Solo para mayores de 18 años.",
  robots: { index: false, follow: true },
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
    >
      <Callout tone="info" title="Todavía no está abierta">
        Esta función todavía no está activa. Mientras tanto, puedes simular entrevistas con IA
        usando tu propia clave o entrenar con el banco de preguntas.
        <div className={outlineStyles.actions}>
          <ButtonLink href={ROUTES.practiceAi}>Practicar con IA</ButtonLink>
          <ButtonLink href={ROUTES.questionBank} variant="secondary">
            Ir al banco de preguntas
          </ButtonLink>
        </div>
      </Callout>
    </OutlinePage>
  );
}
