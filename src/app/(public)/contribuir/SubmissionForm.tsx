"use client";

import { Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field, Input, Panel } from "@/components/ui/Form";
import { Notice } from "@/components/ui/Notice";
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
  const [fieldErrors, setFieldErrors] = useState<SubmissionFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const clearFieldError = (field: keyof SubmissionFieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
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
      setFieldErrors((validation.fieldErrors ?? {}) as SubmissionFieldErrors);
      setFormError(validation.error);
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
        setOrganization("");
        setIndustrySlug("");
        setUrl("");
        setEmail("");
        setWebsite("");
      } else {
        setFieldErrors(outcome.fieldErrors);
        setFormError(outcome.error);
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
    <Panel title="Enviar una propuesta o corrección">
      {syncFromUrl ? (
        <Suspense fallback={null}>
          <SubmissionKindParamSync onResolve={handleUrlKind} />
        </Suspense>
      ) : null}
      <p>
        Todos los envíos entran en la bandeja de revisión editorial. No hace falta tener cuenta ni
        dejar correo, salvo que quieras que te respondamos.
      </p>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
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
          hint="Entre 3 y 160 caracteres."
          error={fieldErrors.title}
        >
          <Input
            id="sub-title"
            name="title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              clearFieldError("title");
            }}
            maxLength={160}
            placeholder={TITLE_PLACEHOLDERS[kind]}
            required
          />
        </Field>

        <Field
          id="sub-details"
          label="Detalles y fuentes"
          hint="Entre 10 y 2000 caracteres. Indica qué cambiar, qué club registras o qué fuente respalda el dato."
          error={fieldErrors.details}
        >
          <textarea
            id="sub-details"
            name="details"
            className={styles.textarea}
            rows={5}
            value={details}
            onChange={(e) => {
              setDetails(e.target.value);
              clearFieldError("details");
            }}
            maxLength={2000}
            required
          />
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
          hint="Solo lo usamos para responderte o confirmar la atribución."
          error={fieldErrors.contactEmail}
        >
          <Input
            id="sub-email"
            name="contactEmail"
            type="email"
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
