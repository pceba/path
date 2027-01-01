"use client";

import Link from "next/link";
import { CompanyLogo } from "@/components/companies/CompanyLogo";
import { Icon } from "@/components/icons";
import { Tag } from "@/components/ui/Tag";
import { matchCompany, type CompanyRef } from "@/lib/companies/match";
import { INDUSTRY_LABELS } from "@/lib/postings/types";
import { activeChecklistItem, checklistProgress } from "@/lib/tracker/derive";
import { deadlineStatus } from "@/lib/tracker/insights";
import { STAGES, STAGE_LABELS, type Application, type Stage } from "@/lib/tracker/types";
import { formatDay } from "./ApplicationCard";
import styles from "./tracker.module.css";

/**
 * Compact semantic table view of all matching applications so students can compare deadlines,
 * stages, and notes side by side. Inline editing is limited to the stage selector; full editing
 * opens `ApplicationForm`.
 */
export function TrackerTable({
  items,
  today,
  companies,
  onMove,
  onEdit,
  onToggleStep,
  togglingKey = null,
}: {
  items: readonly Application[];
  today: string;
  companies: readonly CompanyRef[];
  onMove: (application: Application, stage: Stage) => void;
  onEdit: (id: string, opener: HTMLElement | null) => void;
  onToggleStep: (application: Application, itemId: string) => void;
  togglingKey?: string | null;
}) {
  return (
    <div className={styles.tableWrap} role="region" aria-label="Tabla de candidaturas" tabIndex={0}>
      <table className={styles.table}>
        <caption className="sr-only">Listado de candidaturas</caption>
        <thead>
          <tr>
            <th scope="col">Empresa</th>
            <th scope="col">Puesto</th>
            <th scope="col">Sector</th>
            <th scope="col">Fase</th>
            <th scope="col">Enviada</th>
            <th scope="col">Próximo paso</th>
            <th scope="col">Notas</th>
            <th scope="col">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((a) => {
            const company = matchCompany(a.firm, companies);
            const deadline = deadlineStatus(a, today);
            const checklist = a.checklist ?? [];
            const activeStep = activeChecklistItem(checklist);
            const progress = checklistProgress(checklist);
            const allStepsDone = progress.total > 0 && activeStep === null;
            const hasNext = Boolean(activeStep || a.next_step || a.next_step_on);
            const notePreview = a.notes?.trim() ? a.notes.trim().replace(/\s+/g, " ") : null;

            return (
              <tr key={a.id} data-testid="application" data-app-id={a.id}>
                <th scope="row" className={styles.tableFirmCell}>
                  <div className={styles.tableFirm}>
                    <CompanyLogo name={a.firm} logo={company?.logo} size="sm" />
                    <span className={styles.tableFirmName}>
                      {company ? <Link href={`/empresas/${company.slug}`}>{a.firm}</Link> : a.firm}
                    </span>
                  </div>
                </th>
                <td className={styles.tableRoleCell}>
                  {a.role ? (
                    <span>{a.role}</span>
                  ) : (
                    <span className={styles.tableMuted}>Sin puesto</span>
                  )}
                  {a.url ? (
                    <a
                      href={a.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.tableOfferLink}
                    >
                      Ver oferta
                      <span className="sr-only"> de {a.firm}</span>
                    </a>
                  ) : null}
                </td>
                <td className={styles.tableSectorCell}>
                  {a.industry ? (
                    INDUSTRY_LABELS[a.industry]
                  ) : (
                    <span className={styles.tableMuted}>Sin sector</span>
                  )}
                </td>
                <td className={styles.tableStageCell}>
                  <label className={styles.tableStageLabel}>
                    <span className="sr-only">Fase de {a.firm}</span>
                    <select
                      className={styles.select}
                      value={a.stage}
                      onChange={(e) => onMove(a, e.target.value as Stage)}
                    >
                      {STAGES.map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {STAGE_LABELS[s.slug]}
                        </option>
                      ))}
                    </select>
                  </label>
                </td>
                <td className={styles.tableDateCell}>
                  {a.applied_on ? (
                    <time dateTime={a.applied_on}>{formatDay(a.applied_on)}</time>
                  ) : (
                    <span className={styles.tableMuted}>Sin fecha</span>
                  )}
                </td>
                <td className={styles.tableNextCell}>
                  {activeStep ? (
                    <div className={styles.tableNext}>
                      <div className={styles.tableNextMeta}>
                        <span className={styles.progressBadge} data-testid="checklist-progress">
                          {progress.done}/{progress.total} {progress.total === 1 ? "paso" : "pasos"}
                        </span>
                        {activeStep.due_on ? (
                          <time dateTime={activeStep.due_on} className={styles.tableNextDate}>
                            {formatDay(activeStep.due_on)}
                          </time>
                        ) : null}
                        {deadline ? (
                          <Tag tone={deadline === "overdue" ? "danger" : "warning"}>
                            {deadline === "overdue" ? "Vencido" : "Esta semana"}
                          </Tag>
                        ) : null}
                      </div>
                      <label className={styles.tableStepToggle}>
                        <input
                          type="checkbox"
                          className={styles.stepCheck}
                          checked={activeStep.done}
                          disabled={togglingKey === `${a.id}:${activeStep.id}`}
                          aria-label={`Marcar «${activeStep.text}» como hecho en ${a.firm}`}
                          onChange={() => onToggleStep(a, activeStep.id)}
                        />
                        <span className={styles.tableNextText}>{activeStep.text}</span>
                      </label>
                    </div>
                  ) : allStepsDone ? (
                    <div className={styles.tableNext}>
                      <div className={styles.tableNextMeta}>
                        <span
                          className={styles.progressBadge}
                          data-complete="true"
                          data-testid="checklist-progress"
                        >
                          {progress.done}/{progress.total} {progress.total === 1 ? "paso" : "pasos"}
                        </span>
                      </div>
                      <span className={styles.tableMuted}>Todos los pasos completados</span>
                    </div>
                  ) : hasNext ? (
                    <div className={styles.tableNext}>
                      <div className={styles.tableNextMeta}>
                        {a.next_step_on ? (
                          <time dateTime={a.next_step_on} className={styles.tableNextDate}>
                            {formatDay(a.next_step_on)}
                          </time>
                        ) : null}
                        {deadline ? (
                          <Tag tone={deadline === "overdue" ? "danger" : "warning"}>
                            {deadline === "overdue" ? "Vencido" : "Esta semana"}
                          </Tag>
                        ) : null}
                      </div>
                      {a.next_step ? (
                        <span className={styles.tableNextText}>{a.next_step}</span>
                      ) : null}
                    </div>
                  ) : (
                    <span className={styles.tableMuted}>Sin apuntar</span>
                  )}
                </td>
                <td className={styles.tableNotesCell}>
                  {notePreview ? (
                    <span className={styles.tableNotes} title={notePreview}>
                      {notePreview}
                    </span>
                  ) : (
                    <span className={styles.tableMuted}>Sin notas</span>
                  )}
                </td>
                <td className={styles.tableActionCell}>
                  <button
                    type="button"
                    className={styles.edit}
                    onClick={(e) => onEdit(a.id, e.currentTarget)}
                    aria-label={`Editar ${a.firm}`}
                  >
                    <Icon name="pen" size={18} />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
