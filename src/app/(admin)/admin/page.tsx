import Link from "next/link";
import { getAdminSession } from "@/lib/admin/session";
import type {
  AdminMetricRow,
  AuditLogRecord,
  CommunityReportRecord,
  FeatureFlagRecord,
  ModerationActionRecord,
  SponsorshipSummaryRecord,
  SubmissionRecord,
} from "@/lib/admin/types";
import { AdminDashboard } from "./AdminDashboard";
import styles from "./admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getAdminSession();

  if (!session.ok) {
    return (
      <section className={styles.gate} aria-labelledby="admin-gate-title">
        <h1 id="admin-gate-title" className={styles.title}>
          Acceso restringido
        </h1>
        {session.reason === "unconfigured" ? (
          <p className={styles.details}>
            Supabase no está configurado en este entorno, así que el panel interno no está activo.
          </p>
        ) : null}
        {session.reason === "unauthenticated" ? (
          <>
            <p className={styles.details}>
              Inicia sesión con tu cuenta de administrador para entrar en el panel interno.
            </p>
            <Link href="/entrar?next=/admin" className={styles.gateLink}>
              Ir a iniciar sesión
            </Link>
          </>
        ) : null}
        {session.reason === "mfa_required" ? (
          <>
            <p className={styles.details}>
              El acceso a administración exige verificación en dos pasos (MFA TOTP, nivel aal2)
              exigida también en la base de datos.
            </p>
            <Link href="/cuenta" className={styles.gateLink}>
              Revisar mi cuenta
            </Link>
          </>
        ) : null}
        {session.reason === "forbidden" ? (
          <p className={styles.details}>
            Tu cuenta no tiene un rol de administración asignado en Path.
          </p>
        ) : null}
      </section>
    );
  }

  const [
    submissionsRes,
    flagsRes,
    metricsRes,
    auditRes,
    reportsRes,
    modActionsRes,
    sponsorshipsRes,
  ] = await Promise.all([
    session.supabase
      .from("submissions")
      .select(
        "id, kind, title, organization, industry_slug, url, details, contact_email, status, review_note, reviewed_by, reviewed_at, created_at, updated_at",
      )
      .order("created_at", { ascending: false })
      .limit(100),
    session.supabase
      .from("feature_flags")
      .select("key, enabled, environments, note, updated_by, updated_at")
      .order("key", { ascending: true }),
    session.supabase.rpc("admin_metrics_summary", { p_days: 14 }),
    session.supabase
      .from("audit_log")
      .select("id, at, actor_id, role, action, target_table, target_id, reason, before, after")
      .order("at", { ascending: false })
      .limit(40),
    session.supabase
      .from("community_reports")
      .select("id, target_type, target_id, category, details, status, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    session.supabase
      .from("moderation_actions")
      .select(
        "id, report_id, target_type, target_id, action, reason_code, statement_of_reasons, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(40),
    session.supabase
      .from("sponsorships")
      .select(
        "id, sponsor, title, kind, industry_slugs, disclosure_label, active, starts_at, expires_at",
      )
      .order("starts_at", { ascending: false })
      .limit(50),
  ]);

  return (
    <AdminDashboard
      role={session.role}
      email={session.email}
      initialSubmissions={(submissionsRes.data ?? []) as SubmissionRecord[]}
      initialFlags={(flagsRes.data ?? []) as FeatureFlagRecord[]}
      initialMetrics={(metricsRes.data ?? []) as AdminMetricRow[]}
      initialAudit={(auditRes.data ?? []) as AuditLogRecord[]}
      initialReports={(reportsRes.data ?? []) as CommunityReportRecord[]}
      initialModActions={(modActionsRes.data ?? []) as ModerationActionRecord[]}
      initialSponsorships={(sponsorshipsRes.data ?? []) as SponsorshipSummaryRecord[]}
    />
  );
}
