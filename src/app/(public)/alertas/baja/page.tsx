import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { Text } from "@/components/ui/Typography";
import { isToken } from "@/lib/alerts/validate";
import { unsubscribe } from "./actions";
import styles from "./baja.module.css";

export const metadata: Metadata = {
  title: "Darse de baja de los avisos",
  robots: { index: false },
  // The URL carries the unsubscribe token; never send it on as a Referer (also set as a header in
  // next.config.mjs, this is the belt to those braces).
  referrer: "no-referrer",
};

type Search = Promise<{
  token?: string | string[];
  listo?: string | string[];
  error?: string | string[];
}>;

/**
 * Opened from the email link, no sign-in. GET only shows what will happen: the unsubscribe itself
 * is a POST (server action in ./actions.ts), because mail scanners and link previews fetch GET links
 * on their own. The unguessable token is the credential; a missing, malformed or already used token
 * gets the same neutral page, so nothing is revealed about who is subscribed.
 */
export default async function BajaPage({ searchParams }: { searchParams: Search }) {
  const { token, listo, error } = await searchParams;

  if (listo === "1") {
    return (
      <Page narrow>
        <PageHeader eyebrow="Avisos por email" title="Listo, te hemos dado de baja" />
        <div className={styles.stack}>
          <Text>
            Si este enlace correspondía a una suscripción activa, ya no recibirás más avisos. Puedes
            volver a activarlos cuando quieras desde tu cuenta.
          </Text>
          <ButtonLink href="/" variant="secondary">
            Volver al inicio
          </ButtonLink>
        </div>
      </Page>
    );
  }

  if (!isToken(token)) {
    return (
      <Page narrow>
        <PageHeader eyebrow="Avisos por email" title="Este enlace no es válido" />
        <div className={styles.stack}>
          <Text>
            Puede que esté incompleto o que ya lo hayas usado. Si sigues recibiendo avisos, usa el
            enlace de baja de un correo reciente o desactívalos desde tu cuenta.
          </Text>
          <ButtonLink href="/" variant="secondary">
            Volver al inicio
          </ButtonLink>
        </div>
      </Page>
    );
  }

  return (
    <Page narrow>
      <PageHeader eyebrow="Avisos por email" title="¿Quieres darte de baja?" />
      <div className={styles.stack}>
        <Text>
          Dejarás de recibir el resumen semanal de ofertas. Puedes volver a activarlo cuando quieras
          desde tu cuenta.
        </Text>
        {error ? (
          <Notice tone="alert">
            Algo ha fallado por nuestra parte y no se ha podido dar de baja. Inténtalo de nuevo en
            un rato.
          </Notice>
        ) : null}
        <form action={unsubscribe} className={styles.actions}>
          <input type="hidden" name="token" value={token} />
          <SubmitButton variant="primary" pendingLabel="Dando de baja…">
            Sí, darme de baja
          </SubmitButton>
          <ButtonLink href="/" variant="ghost">
            No, volver al inicio
          </ButtonLink>
        </form>
      </div>
    </Page>
  );
}
