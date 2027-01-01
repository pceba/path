"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Form";
import { Notice } from "@/components/ui/Notice";
import { INDUSTRY_LABELS } from "@/lib/postings/types";
import {
  EMPTY_DRAFT,
  INDUSTRY_SLUGS,
  LIMITS,
  STAGES,
  type ApplicationDraft,
} from "@/lib/tracker/types";
import type { CompanyRef } from "@/lib/companies/match";
import { validateDraft, type DraftErrors } from "@/lib/tracker/validate";
import styles from "./tracker.module.css";

const val = (v: string | null) => v ?? "";

/** Add/edit panel. Validates with the same rules as the server, then hands a clean draft up. */
export function ApplicationForm({
  initial,
  companies = [],
  onSubmit,
  onCancel,
  onDelete,
}: {
  initial: ApplicationDraft | null;
  /** Firms with a profile, suggested while typing the name. */
  companies?: readonly CompanyRef[];
  onSubmit: (draft: ApplicationDraft) => Promise<string | null> | string | null;
  onCancel: () => void;
  onDelete?: () => Promise<void> | void;
}) {
  const editing = initial !== null;
  const start = initial ?? EMPTY_DRAFT;
  const [errors, setErrors] = useState<DraftErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const busy = submitting || deleting;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    const result = validateDraft(data);
    if (!result.ok) {
      setErrors(result.errors);
      setFormError(null);
      return;
    }
    setErrors({});
    setFormError(null);
    setSubmitting(true);
    try {
      setFormError((await onSubmit(result.value)) ?? null);
    } catch {
      setFormError("No hemos podido guardar los cambios. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!onDelete || busy) return;
    setFormError(null);
    setDeleting(true);
    try {
      await onDelete();
    } catch {
      setFormError("No hemos podido eliminar la candidatura. Inténtalo de nuevo.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby="tracker-form-title"
    >
      <h2 id="tracker-form-title" className={styles.formTitle}>
        {editing ? "Editar candidatura" : "Añadir candidatura"}
      </h2>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>La oferta</legend>
        <Field id="f-firm" label="Empresa *" error={errors.firm}>
          <Input
            id="f-firm"
            name="firm"
            list="f-firm-list"
            defaultValue={start.firm}
            maxLength={LIMITS.firm}
            required
            autoFocus
            autoComplete="off"
          />
          <datalist id="f-firm-list">
            {companies.map((c) => (
              <option key={c.slug} value={c.name} />
            ))}
          </datalist>
        </Field>
        <Field id="f-role" label="Puesto o programa" error={errors.role}>
          <Input id="f-role" name="role" defaultValue={val(start.role)} maxLength={LIMITS.role} />
        </Field>
        <Field id="f-industry" label="Sector">
          <select
            id="f-industry"
            name="industry"
            className={styles.select}
            defaultValue={val(start.industry)}
          >
            <option value="">Sin indicar</option>
            {INDUSTRY_SLUGS.map((slug) => (
              <option key={slug} value={slug}>
                {INDUSTRY_LABELS[slug]}
              </option>
            ))}
          </select>
        </Field>
        <Field id="f-url" label="Enlace a la oferta" hint="Solo https://" error={errors.url}>
          <Input
            id="f-url"
            name="url"
            type="url"
            inputMode="url"
            defaultValue={val(start.url)}
            maxLength={LIMITS.url}
            placeholder="https://"
          />
        </Field>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>En qué punto estás</legend>
        <Field id="f-stage" label="Fase">
          <select id="f-stage" name="stage" className={styles.select} defaultValue={start.stage}>
            {STAGES.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="f-applied" label="Fecha de envío" error={errors.applied_on}>
          <Input
            id="f-applied"
            name="applied_on"
            type="date"
            defaultValue={val(start.applied_on)}
          />
        </Field>
        <Field id="f-next" label="Próximo paso" error={errors.next_step}>
          <Input
            id="f-next"
            name="next_step"
            defaultValue={val(start.next_step)}
            maxLength={LIMITS.nextStep}
            placeholder="Ej.: Entrevista con RR. HH."
          />
        </Field>
        <Field id="f-next-on" label="Fecha del paso" error={errors.next_step_on}>
          <Input
            id="f-next-on"
            name="next_step_on"
            type="date"
            defaultValue={val(start.next_step_on)}
          />
        </Field>
      </fieldset>

      <fieldset className={`${styles.group} ${styles.groupFull}`}>
        <legend className={styles.legend}>Contacto</legend>
        <Field id="f-contact-name" label="Nombre del contacto" error={errors.contact_name}>
          <Input
            id="f-contact-name"
            name="contact_name"
            defaultValue={val(start.contact_name)}
            maxLength={LIMITS.contactName}
            placeholder="Ej.: Ana López"
          />
        </Field>
        <Field id="f-contact-role" label="Rol o relación" error={errors.contact_role}>
          <Input
            id="f-contact-role"
            name="contact_role"
            defaultValue={val(start.contact_role)}
            maxLength={LIMITS.contactRole}
            placeholder="Ej.: Recruiter o alumni"
          />
        </Field>
        <Field
          id="f-contact-url-or-email"
          label="Correo o perfil"
          hint="Correo o enlace https://"
          error={errors.contact_url_or_email}
        >
          <Input
            id="f-contact-url-or-email"
            name="contact_url_or_email"
            defaultValue={val(start.contact_url_or_email)}
            maxLength={LIMITS.contactUrlOrEmail}
            placeholder="ana@empresa.com o https://…"
          />
        </Field>
      </fieldset>

      <Field id="f-notes" label="Notas" error={errors.notes}>
        <textarea
          id="f-notes"
          name="notes"
          className={styles.textarea}
          rows={3}
          maxLength={LIMITS.notes}
          defaultValue={val(start.notes)}
        />
      </Field>

      {formError ? <Notice tone="alert">{formError}</Notice> : null}

      <div className={styles.actions}>
        <Button type="submit" disabled={busy} aria-busy={submitting}>
          {submitting ? "Guardando…" : editing ? "Guardar cambios" : "Guardar"}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancelar
        </Button>
        {editing && onDelete ? (
          confirmDelete ? (
            <Button variant="danger" onClick={handleDelete} disabled={busy} aria-busy={deleting}>
              {deleting ? "Eliminando…" : "Sí, eliminar"}
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => setConfirmDelete(true)} disabled={busy}>
              Eliminar
            </Button>
          )
        ) : null}
      </div>
    </form>
  );
}
