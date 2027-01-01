import Link from "next/link";
import type { ReactNode } from "react";
import { CompanyLogo } from "@/components/companies/CompanyLogo";
import { Icon } from "@/components/icons";
import { Tag } from "@/components/ui/Tag";
import { matchCompany, type CompanyRef } from "@/lib/companies/match";
import { INDUSTRY_LABELS } from "@/lib/postings/types";
import { activeChecklistItem, checklistProgress } from "@/lib/tracker/derive";
import type { Deadline } from "@/lib/tracker/insights";
import type { Application } from "@/lib/tracker/types";
import { getContactHref } from "@/lib/tracker/validate";
import styles from "./application-card.module.css";

const dateFmt = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short" });
export function formatDay(iso: string): string {
  return dateFmt.format(new Date(`${iso}T00:00:00`));
}

type CardApplication = Pick<
  Application,
  | "firm"
  | "industry"
  | "role"
  | "applied_on"
  | "next_step"
  | "next_step_on"
  | "checklist"
  | "url"
  | "notes"
  | "contact_name"
  | "contact_role"
  | "contact_url_or_email"
>;

/**
 * One application in three zones that never blend: who and what (logo, firm, role), what comes
 * next (tinted, with its date and whether it is late) and what you can do with it (`actions`).
 * Presentational, so the home shows the same card people get in /candidaturas.
 */
export function ApplicationCard({
  application: a,
  companies,
  deadline = null,
  headingLevel: Heading = "h3",
  actions,
  onToggleStep,
  togglingStepId = null,
}: {
  application: CardApplication;
  /** Known firms, to show the logo and link to the profile. */
  companies: readonly CompanyRef[];
  deadline?: Deadline;
  headingLevel?: "h3" | "h4";
  actions?: ReactNode;
  onToggleStep?: (itemId: string) => void;
  togglingStepId?: string | null;
}) {
  const company = matchCompany(a.firm, companies);
  const checklist = a.checklist ?? [];
  const activeStep = activeChecklistItem(checklist);
  const progress = checklistProgress(checklist);
  const allStepsDone = progress.total > 0 && activeStep === null;
  const hasNext = Boolean(activeStep || a.next_step || a.next_step_on);
  const contactLink = getContactHref(a.contact_url_or_email);
  const hasContact = Boolean(a.contact_name || a.contact_role || contactLink);
  const notePreview = a.notes?.trim() ? a.notes.trim().replace(/\s+/g, " ") : null;
  return (
    <>
      <div className={styles.who}>
        <CompanyLogo name={a.firm} logo={company?.logo} size="sm" />
        {deadline ? (
          <Tag tone={deadline === "overdue" ? "danger" : "warning"}>
            {deadline === "overdue" ? "Vencido" : "Esta semana"}
          </Tag>
        ) : null}
        <div className={styles.names}>
          <Heading className={styles.firm}>
            {company ? <Link href={`/empresas/${company.slug}`}>{a.firm}</Link> : a.firm}
          </Heading>
          {a.role ? <p className={styles.role}>{a.role}</p> : null}
        </div>
      </div>
      {a.industry || a.applied_on || a.url ? (
        <ul className={styles.facts}>
          {a.industry ? <li>{INDUSTRY_LABELS[a.industry]}</li> : null}
          {a.applied_on ? <li>Enviada el {formatDay(a.applied_on)}</li> : null}
          {a.url ? (
            <li>
              <a href={a.url} target="_blank" rel="noopener noreferrer">
                Ver oferta
              </a>
            </li>
          ) : null}
        </ul>
      ) : null}
      <div
        className={styles.next}
        data-deadline={deadline ?? undefined}
        data-empty={(!hasNext && !allStepsDone) || undefined}
        data-done={allStepsDone || undefined}
      >
        <div className={styles.nextHead}>
          <span className={styles.nextHeadLabel}>
            <Icon name="flag" size={14} />
            <span>Próximo paso</span>
          </span>
          {progress.total > 0 ? (
            <span
              className={styles.progressBadge}
              data-complete={allStepsDone || undefined}
              data-testid="checklist-progress"
            >
              {progress.done}/{progress.total} {progress.total === 1 ? "paso" : "pasos"}
            </span>
          ) : null}
        </div>
        {activeStep && onToggleStep ? (
          <label
            className={styles.stepToggle}
            draggable={false}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <input
              type="checkbox"
              className={styles.stepCheck}
              checked={activeStep.done}
              disabled={togglingStepId === activeStep.id}
              aria-label={`Marcar «${activeStep.text}» como hecho en ${a.firm}`}
              onChange={() => onToggleStep(activeStep.id)}
            />
            <span className={styles.nextText}>
              {activeStep.due_on ? (
                <time dateTime={activeStep.due_on}>{formatDay(activeStep.due_on)}</time>
              ) : null}
              <span>{activeStep.text}</span>
            </span>
          </label>
        ) : allStepsDone ? (
          <p className={styles.nextText}>Todos los pasos completados</p>
        ) : hasNext ? (
          <p className={styles.nextText}>
            {a.next_step_on ? (
              <time dateTime={a.next_step_on}>{formatDay(a.next_step_on)}</time>
            ) : null}
            {a.next_step ? <span>{a.next_step}</span> : null}
          </p>
        ) : (
          <p className={styles.nextText}>Sin apuntar</p>
        )}
      </div>
      {hasContact ? (
        <div className={styles.contact} data-testid="card-contact">
          <Icon name="users" size={14} />
          <span className="sr-only">Contacto: </span>
          <div className={styles.contactBody}>
            {a.contact_name || a.contact_role ? (
              <span className={styles.contactMeta}>
                {a.contact_name ? (
                  <span className={styles.contactName}>{a.contact_name}</span>
                ) : null}
                {a.contact_name && a.contact_role ? <span aria-hidden="true">, </span> : null}
                {a.contact_role ? <span>{a.contact_role}</span> : null}
              </span>
            ) : null}
            {contactLink ? (
              <a
                href={contactLink.href}
                className={styles.contactLink}
                {...(contactLink.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                {contactLink.external ? "Ver perfil" : a.contact_url_or_email}
                {contactLink.external ? (
                  <span className="sr-only"> de {a.contact_name ?? a.firm}</span>
                ) : null}
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
      {notePreview ? (
        <p className={styles.notes} title={notePreview} data-testid="card-notes">
          <Icon name="type-guide" size={14} />
          <span className="sr-only">Notas: </span>
          <span className={styles.notesText}>{notePreview}</span>
        </p>
      ) : null}
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </>
  );
}

/** The card's own box, for the list item (or div) that holds an `ApplicationCard`. */
export const applicationCardClass = styles.card!;
