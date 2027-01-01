"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Panel } from "@/components/ui/Form";
import { Notice } from "@/components/ui/Notice";
import { ROUTES } from "@/components/ui/site-data";
import {
  SUBMISSION_KINDS,
  SUBMISSION_KIND_LABELS,
  VALID_INDUSTRY_SLUGS,
  type SubmissionKind,
  type ValidIndustrySlug,
} from "@/lib/admin/types";
import { validateSubmissionInput } from "@/lib/admin/validation";
import { INDUSTRY_META } from "../../../../content/catalog-meta";
import styles from "./contribuir.module.css";
import {
  DEFAULT_SUBMISSION_KIND,
  getLengthCounterState,
  parseSubmissionResponse,
  resolveSubmissionKind,
  type SubmissionFieldErrors,
} from "./submission-helpers";

const INDUSTRY_LABELS = new Map<string, string>(
  INDUSTRY_META.map((item) => [item.slug, item.title]),
);

const TITLE_PLACEHOLDERS: Record<SubmissionKind, string> = {
  asociacion: "Ej.: Club de Consultoría UC3M",
  evento: "Ej.: Noche de casos en Madrid (octubre 2027)",
  correccion: "Ej.: Actualizar salario junior en Consultoría",
  empresa: "Ej.: Añadir o revisar ficha de firma en España",
  patrocinio: "Ej.: Colaboración en Reto Path o Path Semanal",
};

const FIELD_CONTROL_IDS: readonly (readonly [keyof SubmissionFieldErrors, string])[] = [
  ["kind", "sub-kind"],
  ["industrySlug", "sub-industry"],
  ["title", "sub-title"],
  ["details", "sub-details"],
  ["organization", "sub-organization"],
  ["url", "sub-url"],
  ["contactEmail", "sub-email"],
];

function focusFirstInvalidField(form: HTMLFormElement | null, errors: SubmissionFieldErrors): void {
  if (!form) return;
  for (const [field, controlId] of FIELD_CONTROL_IDS) {
    if (!errors[field]) continue;
    const control = form.querySelector<HTMLElement>(`#${controlId}`);
    if (control) {
      control.focus();
      return;
    }
  }
}

interface SubmissionFormProps {
  initialKind?: SubmissionKind;
  contactEmail?: string;
  /** When true, reads `?tipo=` inside a `<Suspense fallback={null}>` boundary without remounting. */
  syncFromUrl?: boolean;
}

/**
 * Reads `?tipo=<kind>` inside a `<Suspense fallback={null}>` boundary so `/contribuir`
 * stays statically prerendered without replacing the form with a loading skeleton.
 */
function SubmissionKindParamSync({ onResolve }: { onResolve: (kind: SubmissionKind) => void }) {
  const searchParams = useSearchParams();
  const raw = searchParams.get("tipo");
  const resolved = resolveSubmissionKind(raw ?? undefined);

  useEffect(() => {
    onResolve(resolved);
  }, [resolved, onResolve]);

  return null;
}

export function SubmissionForm({
  initialKind = DEFAULT_SUBMISSION_KIND,
  contactEmail,
  syncFromUrl = false,
}: SubmissionFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [kind, setKind] = useState<SubmissionKind>(initialKind);
  const userPickedKind = useRef(false);
  const handleUrlKind = useCallback((nextKind: SubmissionKind) => {
    if (!userPickedKind.current) setKind(nextKind);
  }, []);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [organization, setOrganization] = useState("");
  const [industrySlug, setIndustrySlug] = useState<"" | ValidIndustrySlug>("");
  const [url, setUrl] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [titleTouched, setTitleTouched] = useState(false);
  const [detailsTouched, setDetailsTouched] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<SubmissionFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const titleCounter = getLengthCounterState(title, {
    min: 3,
    max: 160,
    touched: titleTouched,
    minWarning: "Añade al menos 3 caracteres para enviar un título claro.",
  });
  const detailsCounter = getLengthCounterState(details, {
    min: 10,
    max: 2000,
    touched: detailsTouched,
    minWarning: "Añade al menos 10 caracteres con el contexto o la fuente.",
  });

  const clearFieldError = (field: keyof SubmissionFieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setFormError(null);
    setSuccessMessage(null);

    const payload = {
      kind,
      title,
      details,
      organization,
      industrySlug,
      url,
      contactEmail: email,
      website,
    };

    const validation = validateSubmissionInput(payload);
    if (!validation.ok) {
      const nextFieldErrors = (validation.fieldErrors ?? {}) as SubmissionFieldErrors;
      setFieldErrors(nextFieldErrors);
      setFormError(validation.error);
      focusFirstInvalidField(formRef.current, nextFieldErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      let body: unknown = null;
      try {
        body = await response.json();
      } catch {
        body = null;
      }

      const outcome = parseSubmissionResponse(response.status, body);
      if (outcome.ok) {
        setSuccessMessage(outcome.message);
        setTitle("");
        setDetails("");
        setTitleTouched(false);
        setDetailsTouched(false);
        setOrganization("");
        setIndustrySlug("");
        setUrl("");
        setEmail("");
        setWebsite("");
      } else {
        setFieldErrors(outcome.fieldErrors);
        setFormError(outcome.error);
        focusFirstInvalidField(formRef.current, outcome.fieldErrors);
      }
    } catch {
      setFormError(
        "No pudimos conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Panel>
      {syncFromUrl ? (
        <Suspense fallback={null}>
          <SubmissionKindParamSync onResolve={handleUrlKind} />
        </Suspense>
      ) : null}
      <p>
        Todos los envíos entran en la bandeja de revisión editorial. No hace falta tener cuenta ni
        dejar correo, salvo que quieras que te respondamos.
      </p>

      <form ref={formRef} className={styles.form} onSubmit={handleSubmit} noValidate>
        <div className={styles.honeypot} aria-hidden="true">
          <label htmlFor="sub-website">Sitio web</label>
          <input
            id="sub-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>

        <div className={styles.formGrid}>
          <Field id="sub-kind" label="Tipo de envío" error={fieldErrors.kind}>
            <select
              id="sub-kind"
              name="kind"
              className={styles.select}
              value={kind}
              onChange={(e) => {
                userPickedKind.current = true;
                setKind(e.target.value as SubmissionKind);
                clearFieldError("kind");
              }}
              required
            >
              {SUBMISSION_KINDS.map((k) => (
                <option key={k} value={k}>
                  {SUBMISSION_KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </Field>

          <Field id="sub-industry" label="Industria (opcional)" error={fieldErrors.industrySlug}>
            <select
              id="sub-industry"
              name="industrySlug"
              className={styles.select}
              value={industrySlug}
              onChange={(e) => {
                setIndustrySlug(e.target.value as "" | ValidIndustrySlug);
                clearFieldError("industrySlug");
              }}
            >
              <option value="">Sin especificar</option>
              {VALID_INDUSTRY_SLUGS.map((slug) => (
                <option key={slug} value={slug}>
                  {INDUSTRY_LABELS.get(slug) ?? slug}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field
          id="sub-title"
          label="Título"
          hint="Resume tu propuesta en una frase clara."
          error={fieldErrors.title}
        >
          <Input
            id="sub-title"
            name="title"
            type="text"
            value={title}
            aria-describedby="sub-title-counter"
            onChange={(e) => {
              setTitle(e.target.value);
              clearFieldError("title");
            }}
            onBlur={() => setTitleTouched(true)}
            maxLength={160}
            placeholder={TITLE_PLACEHOLDERS[kind]}
            required
          />
          <div className={styles.fieldMeta}>
            <span
              role="status"
              aria-live="polite"
              className={styles.counterStatus}
              data-tone={titleCounter.tone}
            >
              {!fieldErrors.title ? titleCounter.statusMessage : ""}
            </span>
            <span id="sub-title-counter" className={styles.counter} data-tone={titleCounter.tone}>
              {titleCounter.trimmedLength} / {titleCounter.max}
            </span>
          </div>
        </Field>

        <Field
          id="sub-details"
          label="Detalles y fuentes"
          hint="Indica qué cambiar, qué club registras o qué fuente respalda el dato."
          error={fieldErrors.details}
        >
          <textarea
            id="sub-details"
            name="details"
            className={styles.textarea}
            rows={5}
            value={details}
            aria-describedby="sub-details-counter"
            onChange={(e) => {
              setDetails(e.target.value);
              clearFieldError("details");
            }}
            onBlur={() => setDetailsTouched(true)}
            maxLength={2000}
            required
          />
          <div className={styles.fieldMeta}>
            <span
              role="status"
              aria-live="polite"
              className={styles.counterStatus}
              data-tone={detailsCounter.tone}
            >
              {!fieldErrors.details ? detailsCounter.statusMessage : ""}
            </span>
            <span
              id="sub-details-counter"
              className={styles.counter}
              data-tone={detailsCounter.tone}
            >
              {detailsCounter.trimmedLength} / {detailsCounter.max}
            </span>
          </div>
        </Field>

        <div className={styles.formGrid}>
          <Field
            id="sub-organization"
            label="Organización o universidad (opcional)"
            error={fieldErrors.organization}
          >
            <Input
              id="sub-organization"
              name="organization"
              type="text"
              autoComplete="organization"
              value={organization}
              onChange={(e) => {
                setOrganization(e.target.value);
                clearFieldError("organization");
              }}
              maxLength={120}
              placeholder="Ej.: UC3M, UPF, empresa o club"
            />
          </Field>

          <Field
            id="sub-url"
            label="Enlace oficial o fuente (opcional)"
            hint="Debe empezar por https://"
            error={fieldErrors.url}
          >
            <Input
              id="sub-url"
              name="url"
              type="url"
              inputMode="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                clearFieldError("url");
              }}
              maxLength={500}
              placeholder="https://"
            />
          </Field>
        </div>

        <Field
          id="sub-email"
          label="Correo de contacto (opcional)"
          hint={
            <>
              Solo lo usamos para responderte o confirmar la atribución. Consulta la{" "}
              <Link href={ROUTES.privacy}>política de privacidad</Link>.
            </>
          }
          error={fieldErrors.contactEmail}
        >
          <Input
            id="sub-email"
            name="contactEmail"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearFieldError("contactEmail");
            }}
            maxLength={254}
            placeholder="nombre@ejemplo.es"
          />
        </Field>

        {formError ? <Notice tone="alert">{formError}</Notice> : null}
        {successMessage ? <Notice tone="status">{successMessage}</Notice> : null}

        <div className={styles.formActions}>
          <Button type="submit" disabled={submitting} aria-busy={submitting}>
            {submitting ? "Enviando…" : "Enviar a revisión"}
          </Button>
          {contactEmail ? (
            <p className={styles.secondaryChannel}>
              ¿Prefieres correo? Escríbenos a <a href={`mailto:${contactEmail}`}>{contactEmail}</a>.
            </p>
          ) : null}
        </div>
      </form>
    </Panel>
  );
}
