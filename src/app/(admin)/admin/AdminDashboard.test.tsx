import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type {
  AuditLogRecord,
  CommunityReportRecord,
  FeatureFlagRecord,
  ModerationActionRecord,
  SubmissionRecord,
} from "@/lib/admin/types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

import AdminLayout from "../layout";
import { AdminDashboard } from "./AdminDashboard";

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

const SUBMISSIONS: SubmissionRecord[] = [
  {
    id: "sub-1",
    kind: "evento",
    title: "Foro de Consultoría Madrid",
    organization: "Asociación Ejemplo",
    industry_slug: "consultoria",
    url: "https://example.org/foro",
    details: "Evento anual para estudiantes.",
    contact_email: "contacto@example.org",
    status: "pending",
    review_note: null,
    reviewed_by: null,
    reviewed_at: null,
    created_at: "2026-12-01T10:00:00Z",
    updated_at: "2026-12-01T10:00:00Z",
  },
];

const REPORTS: CommunityReportRecord[] = [
  {
    id: "rep-1",
    target_type: "question",
    target_id: "q-42",
    category: "spam",
    details: "Contenido promocional no permitido.",
    status: "open",
    created_at: "2026-12-02T12:00:00Z",
  },
];

describe("AdminLayout live region", () => {
  it("mounts persistent visually hidden polite and assertive live regions from initial render", () => {
    const out = html(
      <AdminLayout>
        <p>Contenido</p>
      </AdminLayout>,
    );
    expect(out).toContain('role="status"');
    expect(out).toContain('aria-live="polite"');
    expect(out).toContain('role="alert"');
    expect(out).toContain('aria-live="assertive"');
    expect(out).toContain('data-live-region="polite"');
    expect(out).toContain('data-live-region="assertive"');
  });
});

describe("AdminDashboard Field labels and hints", () => {
  it("renders visible labels with screen-reader context and wires aria-describedby hints on both inputs", () => {
    const out = html(
      <AdminDashboard
        role="owner"
        email="admin@example.org"
        initialSubmissions={SUBMISSIONS}
        initialFlags={[]}
        initialMetrics={[]}
        initialAudit={[]}
        initialReports={REPORTS}
        initialModActions={[]}
        initialSponsorships={[]}
      />,
    );

    // Submission review note field
    expect(out).toMatch(
      /<label[^>]*for="review-note-sub-1"[^>]*>Nota de revisión<span class="sr-only"> para Foro de Consultoría Madrid<\/span><\/label>/,
    );
    expect(out).toMatch(
      /<input[^>]*id="review-note-sub-1"[^>]*aria-describedby="review-note-sub-1-hint"/,
    );
    expect(out).toContain('id="review-note-sub-1-hint"');
    expect(out).toContain("Obligatorio al rechazar.");
    expect(out).not.toMatch(/id="review-note-sub-1"[^>]*placeholder="[^"]*obligatorio/i);

    // DSA statement of reasons field
    expect(out).toMatch(
      /<label[^>]*for="dsa-statement-rep-1"[^>]*>Declaración de motivos DSA<span class="sr-only"> para rep-1<\/span><\/label>/,
    );
    expect(out).toMatch(
      /<input[^>]*id="dsa-statement-rep-1"[^>]*aria-describedby="dsa-statement-rep-1-hint"/,
    );
    expect(out).toContain('id="dsa-statement-rep-1-hint"');
    expect(out).toContain("Mínimo 10 caracteres.");
    expect(out).not.toMatch(/id="dsa-statement-rep-1"[^>]*placeholder="[^"]*mínimo 10/i);

    // No duplicate local live-region role in AdminDashboard
    expect(out).not.toContain('role="status"');
    expect(out).not.toContain('role="alert"');
  });

  it("renders Spanish labels across all admin tabs without raw SQL table names or English enums", () => {
    const reports: CommunityReportRecord[] = [
      {
        id: "rep-2",
        target_type: "practice_profile",
        target_id: "profile-9",
        category: "minor_safety",
        details: "Reporte de seguridad.",
        status: "open",
        created_at: "2026-12-02T12:00:00Z",
      },
    ];
    const modActions: ModerationActionRecord[] = [
      {
        id: 7,
        report_id: "rep-2",
        target_type: "practice_profile",
        target_id: "profile-9",
        action: "hide",
        reason_code: "minor_safety",
        statement_of_reasons: "Perfil ocultado por seguridad de menores.",
        created_at: "2026-12-02T12:30:00Z",
      },
    ];
    const flags: FeatureFlagRecord[] = [
      {
        key: "sponsorships_enabled",
        enabled: true,
        environments: ["development", "preview", "production"],
        note: "Activado en pilotos",
        updated_by: null,
        updated_at: "2026-12-01T10:00:00Z",
      },
    ];
    const audit: AuditLogRecord[] = [
      {
        id: 11,
        at: "2026-12-02T13:00:00Z",
        actor_id: "user-1",
        role: "owner",
        action: "flag.update",
        target_table: "feature_flags",
        target_id: "sponsorships_enabled",
        reason: "Activación controlada",
        before: null,
        after: null,
      },
    ];

    const out = html(
      <AdminDashboard
        role="editor"
        email="editor@example.org"
        initialSubmissions={SUBMISSIONS}
        initialFlags={flags}
        initialMetrics={[{ day: "2026-12-02", key: "page:/industrias/consultoria", count: 12 }]}
        initialAudit={audit}
        initialReports={reports}
        initialModActions={modActions}
        initialSponsorships={[]}
      />,
    );

    // Header role
    expect(out).toContain("Verificación en dos pasos activa (Editor, editor@example.org)");
    expect(out).not.toContain("Sesión MFA verificada");
    expect(out).toContain("Indicadores activos");
    expect(out).toContain("Indicadores (1)");
    expect(out).not.toContain("Flags activos");
    expect(out).not.toContain("Flags (1)");

    // Moderation badges and history in Spanish
    expect(out).toContain("Perfil de práctica");
    expect(out).toContain("Seguridad de menores");
    expect(out).toContain("Abierto");
    expect(out).toContain("Ocultar contenido");
    expect(out).not.toContain("practice_profile");
    expect(out).not.toContain("minor_safety");
    expect(out).not.toContain("moderation_actions");

    // Flags tab: key stays code, environments and permission copy localized
    expect(out).toContain("<code>sponsorships_enabled</code>");
    expect(out).toContain("Desarrollo, Vista previa, Producción");
    expect(out).toContain("Solo propietario");
    expect(out).not.toContain("Solo owner");

    // Metrics tab keeps metric key as code
    expect(out).toContain("<code>page:/industrias/consultoria</code>");

    // Audit tab uses Spanish role, action, target table, and renders manual refresh button
    expect(out).toContain("Actualizar auditoría");
    expect(out).toContain("Propietario");
    expect(out).toContain("Indicador actualizado");
    expect(out).toContain("Indicador de funcionalidad");
    expect(out).not.toContain("feature_flags:");
    expect(out).not.toContain("flag.update");
  });

  it("renders one semantic status Tag per submission and DSA moderation card with inline metadata", () => {
    const reports: CommunityReportRecord[] = [
      {
        id: "rep-2",
        target_type: "practice_profile",
        target_id: "profile-2",
        category: "minor_safety",
        details: "Reporte de prueba.",
        status: "open",
        created_at: "2026-12-02T11:00:00Z",
      },
    ];

    const out = html(
      <AdminDashboard
        role="owner"
        email="owner@example.org"
        initialSubmissions={SUBMISSIONS}
        initialFlags={[]}
        initialMetrics={[]}
        initialAudit={[]}
        initialReports={reports}
        initialModActions={[]}
        initialSponsorships={[]}
      />,
    );

    // One semantic Tag per cardTop (1 pending submission + 1 open DSA report = 2 warning tags).
    expect(out.match(/class="[^"]*tag[^"]*warning[^"]*"/g)).toHaveLength(2);
    // Passive metadata is rendered as inline .metaItem text, not monochrome .tag boxes.
    expect(out).toContain("Evento o convocatoria");
    expect(out).toContain("Consultoría");
    expect(out).toContain("Perfil de práctica");
    expect(out).toContain("Seguridad de menores");
    expect(out.match(/metaItem/g)?.length).toBeGreaterThanOrEqual(6);
  });
});
