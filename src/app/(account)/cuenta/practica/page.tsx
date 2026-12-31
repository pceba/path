import type { Metadata } from "next";
import { assertOnboarded, requireAccountAuth } from "../onboarding";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Tag } from "@/components/ui/Tag";
import { ROUTES } from "@/components/ui/site-data";
import styles from "../../account.module.css";

export const metadata: Metadata = { title: "Práctica en pareja", robots: { index: false } };

/** Same coarse rule as the sign-up gate (`is_old_enough`): year difference, birth year only. */
const ADULT_AGE = 18;

const PLANNED_SETTINGS = [
  {
    title: "Tu perfil de práctica",
    text: "Qué industria quieres ensayar y qué tipo de preguntas, sin datos de contacto ni nada que no haga falta.",
  },
  {
    title: "Tus franjas",
    text: "Los días y horas en que puedes practicar, para encontrar a alguien que coincida.",
  },
  {
    title: "Quién puede participar",
    text: "Solo mayores de 18 años. Lo comprobamos con el año de nacimiento que indicaste al crear la cuenta más una declaración expresa de que tienes 18 años o más. No pedimos documentos de identidad.",
  },
] as const;

/**
 * Outline of the practice profile and time slots for «Práctica en pareja». No backend yet: this
 * page states clearly that the feature is in construction, keeps the 18+ eligibility notice, and
 * summarizes planned settings in a compact hairline list. Signed-out visitors never reach it (the
 * proxy sends everything under /cuenta to sign-in).
 */
export default async function PracticaCuentaPage() {
  const { supabase, user } = await requireAccountAuth("/cuenta/practica");

  const { data: profile } = await supabase
    .from("profiles")
    .select("birth_year, onboarded_at")
    .eq("id", user.id)
    .maybeSingle();
  assertOnboarded(profile, "/cuenta/practica");
  const underAge =
    typeof profile?.birth_year === "number" &&
    new Date().getFullYear() - profile.birth_year < ADULT_AGE;

  return (
    <Page wide>
      <PageHeader
        trail={[{ href: "/cuenta", label: "Mi cuenta" }]}
        title="Práctica en pareja (18+)"
        lead="Aquí prepararás tu perfil de práctica y las franjas en las que puedes ensayar entrevistas con otra persona."
      >
        <Tag tone="muted" variant="mono">
          En construcción
        </Tag>
      </PageHeader>

      <div className={styles.stack}>
        <Notice live={false}>
          Esta sección está en construcción. Todavía no puedes guardar un perfil de práctica ni
          reservar franjas; mientras tanto puedes practicar entrevistas con IA o repasar preguntas
          tipo con rúbrica.
        </Notice>

        {underAge ? (
          <Notice live={false}>
            La práctica en pareja es solo para mayores de 18 años. Mientras tanto puedes practicar
            tú solo con IA, usando tu propia clave.
          </Notice>
        ) : null}

        <ul className={styles.outlineList}>
          {PLANNED_SETTINGS.map((item) => (
            <li key={item.title} className={styles.outlineItem}>
              <h2 className={styles.outlineTitle}>{item.title}</h2>
              <p className={styles.outlineText}>{item.text}</p>
            </li>
          ))}
        </ul>

        <div className={styles.actions}>
          <ButtonLink href={ROUTES.practiceAi} variant="primary">
            Practicar con IA
          </ButtonLink>
          <ButtonLink href={ROUTES.questionBank} variant="secondary">
            Ir al banco de preguntas
          </ButtonLink>
          <ButtonLink href={ROUTES.account} variant="ghost">
            Volver a Mi cuenta
          </ButtonLink>
        </div>
      </div>
    </Page>
  );
}
