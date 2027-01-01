"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Field, Input } from "@/components/ui/Form";
import { Notice } from "@/components/ui/Notice";
import { Tabs } from "@/components/ui/Tabs";
import { Tag, type TagTone } from "@/components/ui/Tag";
import { focusElement, focusHeadingFallback, useListRemovalFocus } from "@/lib/a11y/focus";
import {
  formatAdminRole,
  formatAuditAction,
  formatAuditTargetTable,
  formatFlagEnvironment,
  formatIndustrySlug,
  formatModerationAction,
  formatReportCategory,
  formatReportStatus,
  formatReportTargetType,
  SUBMISSION_KIND_LABELS,
  SUBMISSION_STATUS_LABELS,
  type AdminMetricRow,
  type AdminRole,
  type AuditLogRecord,
  type CommunityReportRecord,
  type FeatureFlagRecord,
  type ModerationActionRecord,
  type SponsorshipSummaryRecord,
  type SubmissionRecord,
  type SubmissionStatus,
} from "@/lib/admin/types";
import styles from "./admin.module.css";

interface AdminDashboardProps {
  role: AdminRole;
  email: string | null;
  initialSubmissions: SubmissionRecord[];
  initialFlags: FeatureFlagRecord[];
  initialMetrics: AdminMetricRow[];
  initialAudit: AuditLogRecord[];
  initialReports: CommunityReportRecord[];
  initialModActions: ModerationActionRecord[];
  initialSponsorships: SponsorshipSummaryRecord[];
}

const SUBMISSION_STATUS_TONE: Record<SubmissionStatus, TagTone> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
  archived: "muted",
};

const REPORT_STATUS_TONE: Record<CommunityReportRecord["status"], TagTone> = {
  open: "warning",
  resolved: "success",
  dismissed: "muted",
};

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("es-ES", {
      dateStyle: "short",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export function AdminDashboard({
  role,
  email,
  initialSubmissions,
  initialFlags,
  initialMetrics,
  initialAudit,
  initialReports,
  initialModActions,
  initialSponsorships,
}: AdminDashboardProps) {
  const router = useRouter();
  const [isRefreshingAudit, startAuditRefresh] = useTransition();
  const [statusFilter, setStatusFilter] = useState<"all" | SubmissionStatus>("pending");
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>(initialSubmissions);
  const [flags, setFlags] = useState<FeatureFlagRecord[]>(initialFlags);
  const [reports, setReports] = useState<CommunityReportRecord[]>(initialReports);
  const [modActions, setModActions] = useState<ModerationActionRecord[]>(initialModActions);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [statements, setStatements] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    message: string;
    tone: "status" | "alert";
  } | null>(null);

  const submissionFocusRefs = useRef<Map<string, HTMLElement>>(new Map());
  const submissionCardRefs = useRef<Map<string, HTMLElement>>(new Map());
  const submissionsEmptyRef = useRef<HTMLParagraphElement>(null);
  const reportFocusRefs = useRef<Map<string, HTMLElement>>(new Map());
  const reportCardRefs = useRef<Map<string, HTMLElement>>(new Map());
  const lastModeratedReportIdRef = useRef<string | null>(null);

  const canReviewSubmissions = role === "owner" || role === "editor";
  const canModerate = role === "owner" || role === "moderator";
  const canToggleFlags = role === "owner";

  const pendingCount = submissions.filter((s) => s.status === "pending").length;
  const openReportsCount = reports.filter((r) => r.status === "open").length;
  const enabledFlagsCount = flags.filter((f) => f.enabled).length;
  const totalMetricHits = initialMetrics.reduce((acc, row) => acc + Number(row.count || 0), 0);

  const visibleSubmissions =
    statusFilter === "all"
      ? submissions
      : submissions.filter((item) => item.status === statusFilter);
  const visibleSubmissionIds = visibleSubmissions.map((item) => item.id);
  const openReportIds = reports.filter((r) => r.status === "open").map((r) => r.id);

  const { recordRemoval: recordSubmissionRemoval } = useListRemovalFocus(
    visibleSubmissionIds,
    (id) => submissionFocusRefs.current.get(id) ?? submissionCardRefs.current.get(id),
    submissionsEmptyRef,
    { getFallback: focusHeadingFallback },
  );

  const { recordRemoval: recordReportRemoval } = useListRemovalFocus(
    openReportIds,
    (id) => reportFocusRefs.current.get(id),
    undefined,
    {
      getFallback: () => {
        const lastId = lastModeratedReportIdRef.current;
        const moderatedCard = lastId ? reportCardRefs.current.get(lastId) : null;
        if (moderatedCard && moderatedCard.isConnected !== false) return moderatedCard;
        return focusHeadingFallback();
      },
    },
  );

  function handleRefreshAudit() {
    startAuditRefresh(() => {
      router.refresh();
    });
  }

  async function handleReview(id: string, status: SubmissionStatus) {
    setFeedback(null);
    setBusyId(id);
    const currentSubmission = submissions.find((item) => item.id === id);
    const reviewNote = notes[id] ?? currentSubmission?.review_note ?? "";
    try {
      const res = await fetch(`/api/admin/submissions/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          status,
          reviewNote,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        submission?: {
          status: SubmissionStatus;
          review_note: string | null;
          reviewed_at: string | null;
          updated_at: string;
        };
      };
      if (!res.ok || !json.ok || !json.submission) {
        setFeedback({
          message: json.error ?? "No se pudo actualizar el envío.",
          tone: "alert",
        });
        return;
      }
      const leavesVisibleList = statusFilter !== "all" && json.submission.status !== statusFilter;
      if (leavesVisibleList) {
        recordSubmissionRemoval(id);
      }
      setSubmissions((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: json.submission!.status,
                review_note: json.submission!.review_note,
                reviewed_at: json.submission!.reviewed_at,
                updated_at: json.submission!.updated_at,
              }
            : item,
        ),
      );
      setNotes((prev) => {
        if (!(id in prev)) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
      if (!leavesVisibleList) {
        focusElement(submissionFocusRefs.current.get(id) ?? submissionCardRefs.current.get(id));
      }
      setFeedback({
        message: `Envío marcado como ${SUBMISSION_STATUS_LABELS[status].toLowerCase()}.`,
        tone: "status",
      });
      router.refresh();
    } catch {
      setFeedback({
        message: "Error de red al guardar la revisión.",
        tone: "alert",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleFlag(flag: FeatureFlagRecord) {
    setFeedback(null);
    setBusyId(flag.key);
    try {
      const nextEnabled = !flag.enabled;
      const res = await fetch(`/api/admin/flags/${flag.key}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ enabled: nextEnabled }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        flag?: FeatureFlagRecord;
      };
      if (!res.ok || !json.ok || !json.flag) {
        setFeedback({
          message: json.error ?? "No se pudo actualizar el indicador.",
          tone: "alert",
        });
        return;
      }
      setFlags((prev) => prev.map((item) => (item.key === flag.key ? json.flag! : item)));
      setFeedback({
        message: `Indicador "${flag.key}" ${json.flag.enabled ? "activado" : "desactivado"} y registrado en auditoría.`,
        tone: "status",
      });
      router.refresh();
    } catch {
      setFeedback({
        message: "Error de red al actualizar el indicador.",
        tone: "alert",
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleModeration(report: CommunityReportRecord, action: "hide" | "dismiss") {
    setFeedback(null);
    setBusyId(report.id);
    try {
      const res = await fetch("/api/admin/moderation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          reportId: report.id,
          targetType: report.target_type,
          targetId: report.target_id,
          action,
          reasonCode: report.category,
          statementOfReasons: statements[report.id] ?? "",
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        action?: ModerationActionRecord;
        reportStatus?: "resolved" | "dismissed";
      };
      if (!res.ok || !json.ok || !json.action || !json.reportStatus) {
        setFeedback({
          message: json.error ?? "No se pudo registrar la decisión de moderación.",
          tone: "alert",
        });
        return;
      }
      lastModeratedReportIdRef.current = report.id;
      recordReportRemoval(report.id);
      setReports((prev) =>
        prev.map((item) =>
          item.id === report.id ? { ...item, status: json.reportStatus! } : item,
        ),
      );
      setModActions((prev) => [json.action!, ...prev]);
      setFeedback({
        message: "Decisión DSA registrada en el historial de moderación.",
        tone: "status",
      });
      router.refresh();
    } catch {
      setFeedback({
        message: "Error de red al registrar la moderación.",
        tone: "alert",
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>Panel interno</h1>
          <p className={styles.subtitle}>
            Verificación en dos pasos activa ({formatAdminRole(role)}
            {email ? `, ${email}` : ""}). Toda acción queda registrada en auditoría.
          </p>
        </div>
      </div>

      <section aria-label="Resumen operativo" className={styles.statBar}>
        <div className={styles.statItem}>
          <p className={styles.statLabel}>Envíos pendientes</p>
          <p className={styles.statValue}>{pendingCount}</p>
        </div>
        <div className={styles.statItem}>
          <p className={styles.statLabel}>Envíos totales</p>
          <p className={styles.statValue}>{submissions.length}</p>
        </div>
        <div className={styles.statItem}>
          <p className={styles.statLabel}>Indicadores activos</p>
          <p className={styles.statValue}>
            {enabledFlagsCount} / {flags.length}
          </p>
        </div>
        <div className={styles.statItem}>
          <p className={styles.statLabel}>Eventos agregados (14 días)</p>
          <p className={styles.statValue}>{totalMetricHits}</p>
        </div>
      </section>

      {feedback ? (
        <div className={styles.feedbackWrap}>
          <Notice tone={feedback.tone}>{feedback.message}</Notice>
        </div>
      ) : null}

      <Tabs
        wide
        label="Secciones de administración"
        items={[
          {
            id: "submissions",
            label: `Bandeja (${pendingCount})`,
            content: (
              <div>
                <div
                  role="group"
                  aria-label="Filtrar envíos por estado"
                  className={styles.filterRow}
                >
                  {(["pending", "approved", "rejected", "archived", "all"] as const).map(
                    (status) => {
                      const label = status === "all" ? "Todos" : SUBMISSION_STATUS_LABELS[status];
                      return (
                        <button
                          key={status}
                          type="button"
                          aria-pressed={statusFilter === status}
                          className={`${styles.filterBtn} ${statusFilter === status ? styles.filterBtnActive : ""}`}
                          onClick={() => setStatusFilter(status)}
                        >
                          {label}
                        </button>
                      );
                    },
                  )}
                </div>

                {visibleSubmissions.length === 0 ? (
                  <p ref={submissionsEmptyRef} tabIndex={-1} className={styles.meta}>
                    No hay envíos en este estado.
                  </p>
                ) : (
                  <div className={styles.list}>
                    {visibleSubmissions.map((item) => (
                      <article
                        key={item.id}
                        ref={(el) => {
                          if (el) submissionCardRefs.current.set(item.id, el);
                          else submissionCardRefs.current.delete(item.id);
                        }}
                        tabIndex={-1}
                        className={styles.queueItem}
                      >
                        <div className={styles.cardTop}>
                          <Tag tone={SUBMISSION_STATUS_TONE[item.status]}>
                            {SUBMISSION_STATUS_LABELS[item.status]}
                          </Tag>
                          <p className={styles.metaLine}>
                            <span className={styles.metaItem}>
                              {SUBMISSION_KIND_LABELS[item.kind]}
                            </span>
                            {item.industry_slug ? (
                              <span className={styles.metaItem}>
                                {formatIndustrySlug(item.industry_slug)}
                              </span>
                            ) : null}
                            <span className={styles.metaItem}>
                              {formatDateTime(item.created_at)}
                            </span>
                          </p>
                        </div>
                        <h2 className={styles.cardTitle}>{item.title}</h2>
                        {item.organization || item.contact_email || item.url ? (
                          <p className={styles.meta}>
                            {[item.organization, item.contact_email, item.url]
                              .filter(Boolean)
                              .join(" | ")}
                          </p>
                        ) : null}
                        <p className={styles.details}>{item.details}</p>
                        {item.review_note ? (
                          <p className={styles.meta}>Nota registrada: {item.review_note}</p>
                        ) : null}

                        {canReviewSubmissions ? (
                          <div className={styles.controls}>
                            <Field
                              id={`review-note-${item.id}`}
                              label={
                                <>
                                  Nota de revisión
                                  <span className="sr-only"> para {item.title}</span>
                                </>
                              }
                              hint="Obligatorio al rechazar."
                            >
                              <Input
                                id={`review-note-${item.id}`}
                                ref={(el) => {
                                  if (el) submissionFocusRefs.current.set(item.id, el);
                                  else submissionFocusRefs.current.delete(item.id);
                                }}
                                type="text"
                                placeholder="Nota interna o motivo de rechazo"
                                value={notes[item.id] ?? item.review_note ?? ""}
                                onChange={(e) =>
                                  setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                                }
                              />
                            </Field>
                            <div className={styles.actions}>
                              <button
                                type="button"
                                aria-label={`Aprobar ${item.title}`}
                                className={`${styles.btn} ${styles.btnPrimary}`}
                                disabled={busyId === item.id || item.status === "approved"}
                                onClick={() => handleReview(item.id, "approved")}
                              >
                                Aprobar
                              </button>
                              <button
                                type="button"
                                aria-label={`Rechazar ${item.title}`}
                                className={styles.btn}
                                disabled={busyId === item.id || item.status === "rejected"}
                                onClick={() => handleReview(item.id, "rejected")}
                              >
                                Rechazar
                              </button>
                              <button
                                type="button"
                                aria-label={`Archivar ${item.title}`}
                                className={styles.btn}
                                disabled={busyId === item.id || item.status === "archived"}
                                onClick={() => handleReview(item.id, "archived")}
                              >
                                Archivar
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
          {
            id: "moderation",
            label: `Moderación DSA (${openReportsCount})`,
            content: (
              <div className={styles.list}>
                {reports.length === 0 ? (
                  <p className={styles.meta}>No hay avisos de comunidad registrados.</p>
                ) : (
                  reports.map((report) => (
                    <article
                      key={report.id}
                      ref={(el) => {
                        if (el) reportCardRefs.current.set(report.id, el);
                        else reportCardRefs.current.delete(report.id);
                      }}
                      tabIndex={-1}
                      className={styles.queueItem}
                    >
                      <div className={styles.cardTop}>
                        <Tag tone={REPORT_STATUS_TONE[report.status] ?? "neutral"}>
                          {formatReportStatus(report.status)}
                        </Tag>
                        <p className={styles.metaLine}>
                          <span className={styles.metaItem}>
                            {formatReportTargetType(report.target_type)}
                          </span>
                          <span className={styles.metaItem}>
                            {formatReportCategory(report.category)}
                          </span>
                          <span className={styles.metaItem}>
                            {formatDateTime(report.created_at)}
                          </span>
                        </p>
                      </div>
                      <p className={styles.meta}>Objetivo: {report.target_id}</p>
                      <p className={styles.details}>{report.details}</p>
                      {canModerate && report.status === "open" ? (
                        <div className={styles.controls}>
                          <Field
                            id={`dsa-statement-${report.id}`}
                            label={
                              <>
                                Declaración de motivos DSA
                                <span className="sr-only"> para {report.id}</span>
                              </>
                            }
                            hint="Mínimo 10 caracteres."
                          >
                            <Input
                              id={`dsa-statement-${report.id}`}
                              ref={(el) => {
                                if (el) reportFocusRefs.current.set(report.id, el);
                                else reportFocusRefs.current.delete(report.id);
                              }}
                              type="text"
                              value={statements[report.id] ?? ""}
                              onChange={(e) =>
                                setStatements((prev) => ({ ...prev, [report.id]: e.target.value }))
                              }
                            />
                          </Field>
                          <div className={styles.actions}>
                            <button
                              type="button"
                              aria-label={`Ocultar contenido ${report.target_id}`}
                              className={`${styles.btn} ${styles.btnPrimary}`}
                              disabled={busyId === report.id}
                              onClick={() => handleModeration(report, "hide")}
                            >
                              Ocultar contenido
                            </button>
                            <button
                              type="button"
                              aria-label={`Descartar aviso ${report.target_id}`}
                              className={styles.btn}
                              disabled={busyId === report.id}
                              onClick={() => handleModeration(report, "dismiss")}
                            >
                              Descartar aviso
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </article>
                  ))
                )}
                {modActions.length > 0 ? (
                  <div
                    className={styles.tableWrap}
                    tabIndex={0}
                    role="region"
                    aria-label="Historial de decisiones de moderación DSA"
                  >
                    <table className={styles.table}>
                      <caption className="sr-only">
                        Historial de decisiones de moderación DSA
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">Fecha</th>
                          <th scope="col">Acción</th>
                          <th scope="col">Motivo</th>
                          <th scope="col">Declaración DSA</th>
                        </tr>
                      </thead>
                      <tbody>
                        {modActions.map((act) => (
                          <tr key={act.id}>
                            <td>{formatDateTime(act.created_at)}</td>
                            <td>{formatModerationAction(act.action)}</td>
                            <td>{formatReportCategory(act.reason_code)}</td>
                            <td>{act.statement_of_reasons}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            ),
          },
          {
            id: "sponsorships",
            label: `Patrocinios (${initialSponsorships.length})`,
            content:
              initialSponsorships.length === 0 ? (
                <p className={styles.feedback}>
                  No hay bloques patrocinados visibles en la base de datos.
                </p>
              ) : (
                <div
                  className={styles.tableWrap}
                  tabIndex={0}
                  role="region"
                  aria-label="Bloques patrocinados"
                >
                  <table className={styles.table}>
                    <caption className="sr-only">Bloques patrocinados</caption>
                    <thead>
                      <tr>
                        <th scope="col">Patrocinador</th>
                        <th scope="col">Título</th>
                        <th scope="col">Etiqueta</th>
                        <th scope="col">Industrias</th>
                        <th scope="col">Ventana</th>
                      </tr>
                    </thead>
                    <tbody>
                      {initialSponsorships.map((sp) => (
                        <tr key={sp.id}>
                          <td>{sp.sponsor}</td>
                          <td>{sp.title}</td>
                          <td>
                            <Tag>{sp.disclosure_label}</Tag>
                          </td>
                          <td>{sp.industry_slugs.map(formatIndustrySlug).join(", ")}</td>
                          <td>
                            {formatDateTime(sp.starts_at)} / {formatDateTime(sp.expires_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ),
          },
          {
            id: "flags",
            label: `Indicadores (${flags.length})`,
            content: (
              <div
                className={styles.tableWrap}
                tabIndex={0}
                role="region"
                aria-label="Indicadores de funcionalidad"
              >
                <table className={styles.table}>
                  <caption className="sr-only">Indicadores de funcionalidad</caption>
                  <thead>
                    <tr>
                      <th scope="col">Clave</th>
                      <th scope="col">Estado</th>
                      <th scope="col">Entornos</th>
                      <th scope="col">Nota</th>
                      <th scope="col">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {flags.map((flag) => (
                      <tr key={flag.key}>
                        <td>
                          <code>{flag.key}</code>
                        </td>
                        <td>{flag.enabled ? "Activo" : "Apagado"}</td>
                        <td>{flag.environments.map(formatFlagEnvironment).join(", ")}</td>
                        <td>{flag.note || "-"}</td>
                        <td>
                          {canToggleFlags ? (
                            <button
                              type="button"
                              aria-label={`${flag.enabled ? "Desactivar" : "Activar"} ${flag.key}`}
                              className={styles.btn}
                              disabled={busyId === flag.key}
                              onClick={() => handleToggleFlag(flag)}
                            >
                              {flag.enabled ? "Desactivar" : "Activar"}
                            </button>
                          ) : (
                            <span className={styles.meta}>Solo propietario</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ),
          },
          {
            id: "metrics",
            label: "Métricas",
            content:
              initialMetrics.length === 0 ? (
                <p className={styles.feedback}>Todavía no hay contadores en los últimos 14 días.</p>
              ) : (
                <div
                  className={styles.tableWrap}
                  tabIndex={0}
                  role="region"
                  aria-label="Métricas agregadas"
                >
                  <table className={styles.table}>
                    <caption className="sr-only">Métricas agregadas de los últimos 14 días</caption>
                    <thead>
                      <tr>
                        <th scope="col">Día</th>
                        <th scope="col">Clave</th>
                        <th scope="col" className={styles.num}>
                          Conteo
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {initialMetrics.map((row) => (
                        <tr key={`${row.day}-${row.key}`}>
                          <td>{row.day}</td>
                          <td>
                            <code>{row.key}</code>
                          </td>
                          <td className={styles.num}>{row.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ),
          },
          {
            id: "audit",
            label: `Auditoría (${initialAudit.length})`,
            content: (
              <div>
                <div className={styles.auditToolbar}>
                  <button
                    type="button"
                    className={styles.btn}
                    disabled={isRefreshingAudit}
                    aria-busy={isRefreshingAudit}
                    onClick={handleRefreshAudit}
                  >
                    {isRefreshingAudit ? "Actualizando auditoría…" : "Actualizar auditoría"}
                  </button>
                </div>
                {initialAudit.length === 0 ? (
                  <p className={styles.feedback}>
                    No hay entradas visibles en el registro de auditoría para tu rol.
                  </p>
                ) : (
                  <div
                    className={styles.tableWrap}
                    tabIndex={0}
                    role="region"
                    aria-label="Registro de auditoría"
                  >
                    <table className={styles.table}>
                      <caption className="sr-only">Registro de auditoría</caption>
                      <thead>
                        <tr>
                          <th scope="col">Fecha</th>
                          <th scope="col">Rol</th>
                          <th scope="col">Acción</th>
                          <th scope="col">Objetivo</th>
                          <th scope="col">Motivo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {initialAudit.map((entry) => (
                          <tr key={entry.id}>
                            <td>{formatDateTime(entry.at)}</td>
                            <td>{formatAdminRole(entry.role)}</td>
                            <td>{formatAuditAction(entry.action)}</td>
                            <td>
                              {formatAuditTargetTable(entry.target_table)}{" "}
                              <code>{entry.target_id}</code>
                            </td>
                            <td>{entry.reason || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
