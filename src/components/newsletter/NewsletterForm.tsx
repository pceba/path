"use client";

import Link from "next/link";
import { useId, useState, type SubmitEvent } from "react";
import type { IndustrySlug } from "../../../content/catalog";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Field, Fieldset, Input, Panel } from "@/components/ui/Form";
import { Notice } from "@/components/ui/Notice";
import { ROUTES } from "@/components/ui/site-data";
import { validateNewsletterInput, type NewsletterFieldErrors } from "@/lib/newsletter/validation";
import styles from "./newsletter.module.css";

type NewsletterIndustryOption = {
  slug: IndustrySlug;
  label: string;
};

export function NewsletterForm({
  enabled,
  industries,
}: {
  enabled: boolean;
  industries: readonly NewsletterIndustryOption[];
}) {
  const emailId = useId();
  const industriesErrorId = useId();
  const privacyId = useId();
  const privacyLabelId = useId();
  const privacyErrorId = useId();

  const [email, setEmail] = useState("");
  const [selected, setSelected] = useState<IndustrySlug[]>([]);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<NewsletterFieldErrors>({});
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  function toggleIndustry(slug: IndustrySlug) {
    setSelected((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug],
    );
    setFieldErrors((prev) => ({ ...prev, industries: undefined }));
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enabled || submitting) return;

    setError(null);
    setSubmittedMessage(null);

    const check = validateNewsletterInput({
      email,
      industries: selected,
      acceptedPrivacy,
    });

    if (!check.ok) {
      setError(check.error);
      setFieldErrors(check.fieldErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: check.data.email,
          industries: check.data.industries,
          acceptedPrivacy: true,
        }),
      });

      const body = (await res.json().catch(() => null)) as {
        ok?: boolean;
        message?: string;
        error?: string;
        fieldErrors?: NewsletterFieldErrors;
      } | null;

      if (!res.ok || !body?.ok) {
        setError(body?.error ?? "No hemos podido registrar tu solicitud ahora mismo.");
        if (body?.fieldErrors) setFieldErrors(body.fieldErrors);
        return;
      }

      setSubmittedMessage(
        body.message ??
          "Solicitud registrada. Si ese correo es válido, recibirás un enlace para confirmar tu suscripción.",
      );
      setEmail("");
      setSelected([]);
      setAcceptedPrivacy(false);
    } catch {
      setError("No hemos podido conectar con el servidor. Inténtalo de nuevo en unos minutos.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Panel title="Apúntate a Path Semanal">
      <p>
        Eliges tus industrias y confirmas tu correo. Solo usamos tus intereses para sumar cuántas
        personas siguen cada sector, nunca para perfilarte.
      </p>

      {!enabled ? (
        <Notice tone="status" live={false}>
          Path Semanal abrirá con el lanzamiento de 2027. Mientras tanto, puedes activar las alertas
          semanales de ofertas con tu cuenta.
          <Link href={ROUTES.alerts} className={styles.inlineLink}>
            Ir a alertas de ofertas
          </Link>
        </Notice>
      ) : null}

      {submittedMessage ? <Notice tone="status">{submittedMessage}</Notice> : null}
      {error ? <Notice tone="alert">{error}</Notice> : null}

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <fieldset className={styles.fieldsetInner} disabled={!enabled || submitting}>
          <Fieldset legend="Industrias que te interesan (elige al menos una)">
            <div
              className={styles.chips}
              role="group"
              aria-label="Industrias"
              aria-describedby={fieldErrors.industries ? industriesErrorId : undefined}
            >
              {industries.map((industry) => (
                <Chip
                  key={industry.slug}
                  pressed={selected.includes(industry.slug)}
                  onClick={() => toggleIndustry(industry.slug)}
                  disabled={!enabled || submitting}
                >
                  {industry.label}
                </Chip>
              ))}
            </div>
            {fieldErrors.industries ? (
              <p id={industriesErrorId} className={styles.fieldError} role="alert">
                {fieldErrors.industries}
              </p>
            ) : null}
          </Fieldset>

          <Field
            id={emailId}
            label="Correo electrónico"
            hint="Te enviaremos un enlace de confirmación antes de mandarte el primer número."
            error={fieldErrors.email}
          >
            <Input
              id={emailId}
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="tu.nombre@universidad.es"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }}
              required
            />
          </Field>

          <div>
            <div className={styles.privacyRow}>
              <input
                id={privacyId}
                type="checkbox"
                className={styles.privacyCheckbox}
                checked={acceptedPrivacy}
                onChange={(event) => {
                  setAcceptedPrivacy(event.target.checked);
                  if (fieldErrors.acceptedPrivacy) {
                    setFieldErrors((prev) => ({ ...prev, acceptedPrivacy: undefined }));
                  }
                }}
                aria-labelledby={privacyLabelId}
                aria-invalid={fieldErrors.acceptedPrivacy ? "true" : undefined}
                aria-describedby={fieldErrors.acceptedPrivacy ? privacyErrorId : undefined}
              />
              <span id={privacyLabelId}>
                <label htmlFor={privacyId} className={styles.privacyLabel}>
                  He leído y acepto la
                </label>{" "}
                <Link href={ROUTES.privacy} className={styles.privacyLink}>
                  política de privacidad
                </Link>{" "}
                para recibir Path Semanal cada domingo.
              </span>
            </div>
            {fieldErrors.acceptedPrivacy ? (
              <p id={privacyErrorId} className={styles.fieldError} role="alert">
                {fieldErrors.acceptedPrivacy}
              </p>
            ) : null}
          </div>

          <div className={styles.actions}>
            <Button type="submit" variant="primary" disabled={!enabled || submitting}>
              {!enabled
                ? "Disponible en 2027"
                : submitting
                  ? "Enviando solicitud..."
                  : "Recibir Path Semanal"}
            </Button>
            <p className={styles.finePrint}>
              Sin píxeles de apertura ni rastreo de clics. Baja en un clic y borrado completo en
              cualquier momento.
            </p>
          </div>
        </fieldset>
      </form>
    </Panel>
  );
}
