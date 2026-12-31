import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAccountAuth, sanitizeAccountNext } from "../onboarding";
import { Checkbox, Field, Fieldset, Input, Panel } from "@/components/ui/Form";
import { Notice } from "@/components/ui/Notice";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/components/ui/site-data";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { IndustryCheckboxes } from "@/components/account/IndustryCheckboxes";
import { completeOnboarding } from "../actions";
import styles from "../../account.module.css";

export const metadata: Metadata = { title: "Bienvenida", robots: { index: false } };

const MESSAGES: Record<string, string> = {
  terminos: "Para continuar, acepta la política de privacidad y las condiciones.",
  sectores: "Algún sector seleccionado no es válido. Elige solo opciones de la lista.",
  guardar: "No hemos podido guardar tus datos. Inténtalo de nuevo.",
};

export default async function BienvenidaPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next } = await searchParams;
  const safeNext = sanitizeAccountNext(next);
  const { supabase, user } = await requireAccountAuth();

  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarded_at")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.onboarded_at) redirect(safeNext);

  return (
    <Page wide>
      <PageHeader
        eyebrow="Tu cuenta"
        title="Bienvenida"
        lead="Cuéntanos un poco para personalizar la guía. Todo es opcional salvo aceptar las condiciones."
      />
      <div className={styles.stack}>
        <Panel>
          <form action={completeOnboarding} className={styles.form}>
            <input type="hidden" name="next" value={safeNext} />
            {error ? <Notice tone="alert">{MESSAGES[error] ?? MESSAGES.guardar}</Notice> : null}
            <Field id="display_name" label="Cómo quieres que te llamemos">
              <Input id="display_name" name="display_name" autoComplete="name" maxLength={80} />
            </Field>
            <Field id="degree" label="Estudios">
              <Input id="degree" name="degree" maxLength={120} />
            </Field>
            <IndustryCheckboxes />
            <Fieldset legend="Condiciones">
              <div className={styles.consentRow}>
                <input
                  id="accept_terms"
                  name="accept_terms"
                  type="checkbox"
                  className={styles.consentCheckbox}
                  required
                  aria-labelledby="accept_terms_label"
                />
                <span id="accept_terms_label">
                  <label htmlFor="accept_terms" className={styles.consentLabel}>
                    He leído y acepto la
                  </label>{" "}
                  <Link href={ROUTES.privacy} className={styles.consentLink}>
                    política de privacidad
                  </Link>{" "}
                  y las{" "}
                  <Link href={ROUTES.terms} className={styles.consentLink}>
                    condiciones de uso
                  </Link>
                  .
                </span>
              </div>
              <Checkbox name="marketing_opt_in">
                Quiero recibir avisos por correo (opcional; puedes retirarlo cuando quieras)
              </Checkbox>
            </Fieldset>
            <div className={styles.actions}>
              <SubmitButton pendingLabel="Guardando…">Guardar y continuar</SubmitButton>
            </div>
          </form>
        </Panel>
      </div>
    </Page>
  );
}
