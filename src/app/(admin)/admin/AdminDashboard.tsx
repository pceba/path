"use client";

import { useState } from "react";
import {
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

type TabId = "submissions" | "moderation" | "sponsorships" | "flags" | "metrics" | "audit";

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
  const [activeTab, setActiveTab] = useState<TabId>("submissions");
  const [statusFilter, setStatusFilter] = useState<"all" | SubmissionStatus>("pending");
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>(initialSubmissions);
  const [flags, setFlags] = useState<FeatureFlagRecord[]>(initialFlags);
  const [reports, setReports] = useState<CommunityReportRecord[]>(initialReports);
  const [modActions, setModActions] = useState<ModerationActionRecord[]>(initialModActions);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [statements, setStatements] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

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

  async function handleReview(id: string, status: SubmissionStatus) {
    setFeedback(null);
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/submissions/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          status,
          reviewNote: notes[id] ?? "",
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
        setFeedback(json.error ?? "No se pudo actualizar el envío.");
        return;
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
      setFeedback(`Envío marcado como ${SUBMISSION_STATUS_LABELS[status].toLowerCase()}.`);
    } catch {
      setFeedback("Error de red al guardar la revisión.");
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
        setFeedback(json.error ?? "No se pudo actualizar el flag.");
        return;
      }
      setFlags((prev) => prev.map((item) => (item.key === flag.key ? json.flag! : item)));
      setFeedback(
        `Flag "${flag.key}" ${json.flag.enabled ? "activado" : "desactivado"} y registrado en auditoría.`,
      );
    } catch {
      setFeedback("Error de red al actualizar el flag.");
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
        setFeedback(json.error ?? "No se pudo registrar la decisión de moderación.");
        return;
      }
      setReports((prev) =>
        prev.map((item) =>
          item.id === report.id ? { ...item, status: json.reportStatus! } : item,
        ),
      );
      setModActions((prev) => [json.action!, ...prev]);
      setFeedback("Decisión DSA registrada en moderation_actions.");
    } catch {
      setFeedback("Error de red al registrar la moderación.");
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
            Sesión MFA verificada ({role}
            {email ? `, ${email}` : ""}). Toda acción queda registrada en auditoría.
          </p>
        </div>
      </div>

      <section aria-label="Resumen operativo" className={styles.summaryGrid}>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Envíos pendientes</p>
          <p className={styles.statValue}>{pendingCount}</p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Envíos totales</p>
          <p className={styles.statValue}>{submissions.length}</p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Flags activos</p>
          <p className={styles.statValue}>
            {enabledFlagsCount} / {flags.length}
          </p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Eventos agregados (14 días)</p>
          <p className={styles.statValue}>{totalMetricHits}</p>
        </div>
      </section>

      <div role="tablist" aria-label="Secciones de administración" className={styles.tabs}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "submissions"}
          className={`${styles.tab} ${activeTab === "submissions" ? styles.tabActive : ""}`}
          onClick={() => setActiveTab("submissions")}
        >
          Bandeja ({pendingCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "moderation"}
          className={`${styles.tab} ${activeTab === "moderation" ? styles.tabActive : ""}`}
          onClick={() => setActiveTab("moderation")}
        >
          Moderación DSA ({openReportsCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "sponsorships"}
          className={`${styles.tab} ${activeTab === "sponsorships" ? styles.tabActive : ""}`}
          onClick={() => setActiveTab("sponsorships")}
        >
          Patrocinios ({initialSponsorships.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "flags"}
          className={`${styles.tab} ${activeTab === "flags" ? styles.tabActive : ""}`}
          onClick={() => setActiveTab("flags")}
        >
          Flags ({flags.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "metrics"}
          className={`${styles.tab} ${activeTab === "metrics" ? styles.tabActive : ""}`}
          onClick={() => setActiveTab("metrics")}
        >
          Métricas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "audit"}
          className={`${styles.tab} ${activeTab === "audit" ? styles.tabActive : ""}`}
          onClick={() => setActiveTab("audit")}
        >
          Auditoría ({initialAudit.length})
        </button>
      </div>

      {feedback ? (
        <div role="status" className={styles.feedback}>
          {feedback}
        </div>
      ) : null}

      {activeTab === "submissions" ? (
        <section aria-label="Bandeja de envíos">
          <div className={styles.filterRow}>
            {(["pending", "approved", "rejected", "archived", "all"] as const).map((status) => (
              <button
                key={status}
                type="button"
                className={`${styles.filterBtn} ${statusFilter === status ? styles.filterBtnActive : ""}`}
                onClick={() => setStatusFilter(status)}
              >
                {status === "all" ? "Todos" : SUBMISSION_STATUS_LABELS[status]}
              </button>
            ))}
          </div>

          {visibleSubmissions.length === 0 ? (
            <p className={styles.meta}>No hay envíos en este estado.</p>
          ) : (
            <div className={styles.list}>
              {visibleSubmissions.map((item) => (
                <article key={item.id} className={styles.card}>
                  <div className={styles.cardTop}>
                    <span className={styles.tag}>{SUBMISSION_KIND_LABELS[item.kind]}</span>
                    <span className={styles.tag}>{SUBMISSION_STATUS_LABELS[item.status]}</span>
                    {item.industry_slug ? (
                      <span className={styles.tag}>{item.industry_slug}</span>
                    ) : null}
                    <span className={styles.meta}>{formatDateTime(item.created_at)}</span>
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
                      <input
                        type="text"
                        aria-label={`Nota de revisión para ${item.title}`}
                        placeholder="Nota interna o motivo de rechazo (obligatorio al rechazar)"
                        value={notes[item.id] ?? item.review_note ?? ""}
                        onChange={(e) =>
                          setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className={styles.noteInput}
                      />
                      <div className={styles.actions}>
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.btnPrimary}`}
                          disabled={busyId === item.id || item.status === "approved"}
                          onClick={() => handleReview(item.id, "approved")}
                        >
                          Aprobar
                        </button>
                        <button
                          type="button"
                          className={styles.btn}
                          disabled={busyId === item.id || item.status === "rejected"}
                          onClick={() => handleReview(item.id, "rejected")}
                        >
                          Rechazar
                        </button>
                        <button
                          type="button"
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
        </section>
      ) : null}

      {activeTab === "moderation" ? (
        <section aria-label="Cola de moderación DSA" className={styles.list}>
          {reports.length === 0 ? (
            <p className={styles.meta}>No hay avisos de comunidad registrados.</p>
          ) : (
            reports.map((report) => (
              <article key={report.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={styles.tag}>{report.target_type}</span>
                  <span className={styles.tag}>{report.category}</span>
                  <span className={styles.tag}>{report.status}</span>
                  <span className={styles.meta}>{formatDateTime(report.created_at)}</span>
                </div>
                <p className={styles.meta}>Objetivo: {report.target_id}</p>
                <p className={styles.details}>{report.details}</p>
                {canModerate && report.status === "open" ? (
                  <div className={styles.controls}>
                    <input
                      type="text"
                      aria-label={`Declaración de motivos DSA para ${report.id}`}
                      placeholder="Declaración de motivos DSA (mínimo 10 caracteres)"
                      value={statements[report.id] ?? ""}
                      onChange={(e) =>
                        setStatements((prev) => ({ ...prev, [report.id]: e.target.value }))
                      }
                      className={styles.noteInput}
                    />
                    <div className={styles.actions}>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnPrimary}`}
                        disabled={busyId === report.id}
                        onClick={() => handleModeration(report, "hide")}
                      >
                        Ocultar contenido
                      </button>
                      <button
                        type="button"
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
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Acción</th>
                    <th>Motivo</th>
                    <th>Declaración DSA</th>
                  </tr>
                </thead>
                <tbody>
                  {modActions.map((act) => (
                    <tr key={act.id}>
                      <td>{formatDateTime(act.created_at)}</td>
                      <td>
                        <code>{act.action}</code>
                      </td>
                      <td>{act.reason_code}</td>
                      <td>{act.statement_of_reasons}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : null}

      {activeTab === "sponsorships" ? (
        <section aria-label="Patrocinios" className={styles.tableWrap}>
          {initialSponsorships.length === 0 ? (
            <p className={styles.feedback}>
              No hay bloques patrocinados visibles en la base de datos.
            </p>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Patrocinador</th>
                  <th>Título</th>
                  <th>Etiqueta</th>
                  <th>Industrias</th>
                  <th>Ventana</th>
                </tr>
              </thead>
              <tbody>
                {initialSponsorships.map((sp) => (
                  <tr key={sp.id}>
                    <td>{sp.sponsor}</td>
                    <td>{sp.title}</td>
                    <td>
                      <span className={styles.tag}>{sp.disclosure_label}</span>
                    </td>
                    <td>{sp.industry_slugs.join(", ")}</td>
                    <td>
                      {formatDateTime(sp.starts_at)} / {formatDateTime(sp.expires_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ) : null}

      {activeTab === "flags" ? (
        <section aria-label="Feature flags" className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Clave</th>
                <th>Estado</th>
                <th>Entornos</th>
                <th>Nota</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {flags.map((flag) => (
                <tr key={flag.key}>
                  <td>
                    <code>{flag.key}</code>
                  </td>
                  <td>{flag.enabled ? "Activo" : "Apagado"}</td>
                  <td>{flag.environments.join(", ")}</td>
                  <td>{flag.note || "-"}</td>
                  <td>
                    {canToggleFlags ? (
                      <button
                        type="button"
                        className={styles.btn}
                        disabled={busyId === flag.key}
                        onClick={() => handleToggleFlag(flag)}
                      >
                        {flag.enabled ? "Desactivar" : "Activar"}
                      </button>
                    ) : (
                      <span className={styles.meta}>Solo owner</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      {activeTab === "metrics" ? (
        <section aria-label="Métricas agregadas" className={styles.tableWrap}>
          {initialMetrics.length === 0 ? (
            <p className={styles.feedback}>Todavía no hay contadores en los últimos 14 días.</p>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Día</th>
                  <th>Clave</th>
                  <th className={styles.num}>Conteo</th>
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
          )}
        </section>
      ) : null}

      {activeTab === "audit" ? (
        <section aria-label="Registro de auditoría" className={styles.tableWrap}>
          {initialAudit.length === 0 ? (
            <p className={styles.feedback}>
              No hay entradas visibles en el registro de auditoría para tu rol.
            </p>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Rol</th>
                  <th>Acción</th>
                  <th>Objetivo</th>
                  <th>Motivo</th>
                </tr>
              </thead>
              <tbody>
                {initialAudit.map((entry) => (
                  <tr key={entry.id}>
                    <td>{formatDateTime(entry.at)}</td>
                    <td>{entry.role}</td>
                    <td>
                      <code>{entry.action}</code>
                    </td>
                    <td>
                      <code>
                        {entry.target_table}:{entry.target_id}
                      </code>
                    </td>
                    <td>{entry.reason || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ) : null}
    </div>
  );
}
