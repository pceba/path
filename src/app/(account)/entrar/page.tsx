import type { Metadata } from "next";
import Link from "next/link";
import {
  ButtonLink,
  Checkbox,
  Field,
  Fieldset,
  Input,
  Notice,
  Page,
  PageHeader,
  Panel,
  SubmitButton,
} from "@/components/ui";
import { AuthTabs } from "@/components/account/AuthTabs";
import ui from "@/components/account/account-ui.module.css";
import { requestMagicLink } from "./actions";
import styles from "../account.module.css";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

const ERRORS: Record<string, string> = {
  email: "Escribe un correo válido.",
  anio: "Escribe tu año de nacimiento con 4 cifras (por ejemplo, 2005).",
  edad: "Hay que tener 16 años o más para crear una cuenta. Toda la guía sigue siendo pública y gratis sin cuenta.",
  config: "El inicio de sesión aún no está configurado en este entorno.",
  servicio: "No hemos podido enviar el enlace. Inténtalo de nuevo en unos minutos.",
  limite: "Hemos enviado demasiados enlaces en poco tiempo. Espera una hora y vuelve a probar.",
  enlace: "Este enlace ha caducado, ya se usó o se ha abierto en otro navegador. Pide uno nuevo.",
};

export default async function EntrarPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; enviado?: string; next?: string; modo?: string }>;
}) {
  const { error, enviado, next, modo } = await searchParams;
  const mode = modo === "crear" ? "crear" : "entrar";
  const creating = mode === "crear";
  const safeNext = next && next.startsWith("/cuenta") ? next : "/cuenta";

  const retryParams = new URLSearchParams();
  if (creating) retryParams.set("modo", "crear");
  if (safeNext !== "/cuenta") retryParams.set("next", safeNext);
  const retryHref = retryParams.size > 0 ? `/entrar?${retryParams.toString()}` : "/entrar";

  const createParams = new URLSearchParams({ modo: "crear" });
  if (safeNext !== "/cuenta") createParams.set("next", safeNext);
  const createHref = `/entrar?${createParams.toString()}`;

  return (
    <Page wide>
      <div className={styles.split}>
        <PageHeader
          eyebrow="Tu cuenta"
          title={creating ? "Crear cuenta" : "Entrar"}
          lead="Toda la guía es pública. La cuenta solo sirve para guardar tu progreso, recibir alertas de ofertas y practicar con tu propia clave de IA."
        >
          <ul className={styles.points}>
            <li>Sin contraseñas: te mandamos un enlace de un solo uso.</li>
            <li>Solo pedimos tu año de nacimiento para comprobar la edad mínima (16).</li>
            <li>Puedes descargar o borrar tus datos cuando quieras.</li>
          </ul>
        </PageHeader>

        <Panel>
          <AuthTabs mode={mode} next={safeNext} />
          {enviado ? (
            <div className={styles.form}>
              <Notice>
                Si el correo es válido, te hemos enviado un enlace para{" "}
                {creating ? "crear tu cuenta" : "entrar"}.
              </Notice>
              <ul className={ui.tips}>
                <li>Mira también en spam o en correo no deseado.</li>
                <li>El enlace vale aproximadamente una hora y solo funciona una vez.</li>
                <li>Ábrelo en este mismo navegador.</li>
                {creating ? null : (
                  <li>
                    Si no llega nada, quizá aún no tienes cuenta:{" "}
                    <Link href={createHref}>crea una</Link>.
                  </li>
                )}
              </ul>
              <div className={styles.actions}>
                <ButtonLink href={retryHref} variant="secondary">
                  Probar con otro correo o pedir otro enlace
                </ButtonLink>
              </div>
            </div>
          ) : (
            <form action={requestMagicLink} className={styles.form}>
              {error && ERRORS[error] ? <Notice tone="alert">{ERRORS[error]}</Notice> : null}
              <input type="hidden" name="next" value={safeNext} />
              <input type="hidden" name="mode" value={mode} />
              <Field id="email" label="Correo electrónico">
                <Input id="email" name="email" type="email" autoComplete="email" required />
              </Field>
              {creating ? (
                <Fieldset legend="Edad mínima">
                  <p className={styles.note}>
                    Solo pedimos tu año de nacimiento para comprobar la edad mínima; no guardamos tu
                    fecha completa.
                  </p>
                  <Field id="birth_year" label="Año de nacimiento">
                    <Input
                      id="birth_year"
                      name="birth_year"
                      inputMode="numeric"
                      pattern="\d{4}"
                      maxLength={4}
                      autoComplete="bday-year"
                      required
                    />
                  </Field>
                  <Checkbox name="age_ok" required>
                    Confirmo que tengo 16 años o más
                  </Checkbox>
                </Fieldset>
              ) : null}
              <div className={styles.actions}>
                <SubmitButton pendingLabel="Enviando…">
                  {creating ? "Crear mi cuenta" : "Enviarme el enlace"}
                </SubmitButton>
              </div>
              <p className={styles.note}>
                No usamos contraseñas: te mandamos un enlace de un solo uso.
              </p>
            </form>
          )}
        </Panel>
      </div>
    </Page>
  );
}
