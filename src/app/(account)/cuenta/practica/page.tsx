import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ButtonLink, Notice, Page, PageHeader, Panel, ROUTES, Text } from "@/components/ui";
import styles from "../../account.module.css";

export const metadata: Metadata = { title: "Práctica en pareja", robots: { index: false } };

/** Same coarse rule as the sign-up gate (`is_old_enough`): year difference, birth year only. */
const ADULT_AGE = 18;

/**
 * Outline of the practice profile and time slots for «Práctica en pareja». No backend yet: this
 * page only says what will live here and how the 18+ gate works. Signed-out visitors never reach
 * it (the proxy sends everything under /cuenta to sign-in).
 */
export default async function PracticaCuentaPage() {
  const supabase = await createClient();
  if (!supabase) redirect("/entrar?error=config");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/entrar?next=/cuenta/practica");

  const { data: profile } = await supabase
    .from("profiles")
    .select("birth_year")
    .eq("id", auth.user.id)
    .maybeSingle();
  const underAge =
    typeof profile?.birth_year === "number" &&
    new Date().getFullYear() - profile.birth_year < ADULT_AGE;

  return (
    <Page wide>
      <PageHeader
        trail={[{ href: "/cuenta", label: "Mi cuenta" }]}
        title="Práctica en pareja (18+)"
        lead="Aquí prepararás tu perfil de práctica y las franjas en las que puedes ensayar entrevistas con otra persona."
      />

      <div className={styles.stack}>
        <Notice live={false}>
          La práctica en pareja todavía no está activa. Mientras tanto, puedes practicar entrevistas
          con IA usando tu propia clave o repasar preguntas tipo con rúbrica.
        </Notice>

        {underAge ? (
          <Notice>
            La práctica en pareja es solo para mayores de 18 años. Mientras tanto puedes practicar
            tú solo con IA, usando tu propia clave.
          </Notice>
        ) : null}

        <Panel title="Tu perfil de práctica">
          <Text>
            Qué industria quieres ensayar y qué tipo de preguntas, sin datos de contacto ni nada que
            no haga falta.
          </Text>
        </Panel>

        <Panel title="Tus franjas">
          <Text>
            Los días y horas en que puedes practicar, para encontrar a alguien que coincida.
          </Text>
        </Panel>

        <Panel title="Quién puede participar">
          <Text>
            Solo mayores de 18 años. Lo comprobamos con el año de nacimiento que indicaste al crear
            la cuenta más una declaración expresa de que tienes 18 años o más. No pedimos documentos
            de identidad.
          </Text>
        </Panel>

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
