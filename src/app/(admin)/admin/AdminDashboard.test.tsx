import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CommunityReportRecord, SubmissionRecord } from "@/lib/admin/types";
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
});
