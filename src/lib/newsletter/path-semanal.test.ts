import { describe, expect, it } from "vitest";
import {
  isSponsorActive,
  renderPathSemanal,
  type WeeklyIssueInput,
} from "../../../emails/path-semanal";

const NOW = new Date("2027-09-12T17:00:00Z");

const BASE_ISSUE: WeeklyIssueInput = {
  issueNumber: 12,
  dateLabel: "12 sep 2027",
  subject: "Ventanas de consultoría y banca esta semana",
  intro: "Cinco datos revisados para preparar la semana sin ruido.",
  blocks: [
    {
      heading: "Qué abre esta semana",
      body: "Dos programas publican fechas oficiales en Madrid.",
      href: "https://pathcareers.app/calendario",
      linkLabel: "Abrir calendario",
    },
  ],
  unsubscribeUrl: "https://pathcareers.app/api/newsletter/baja?token=test-token",
  sponsor: {
    sponsor: "Firma Colaboradora",
    title: "Jornada abierta de casos en Madrid",
    summary: "Sesión presencial gratuita para estudiantes de últimos cursos.",
    href: "https://example.com/jornada",
    ctaLabel: "Ver convocatoria oficial",
    startsAt: "2027-09-01T00:00:00Z",
    expiresAt: "2027-09-30T23:59:59Z",
  },
};

describe("Path Semanal E28 sponsor slot", () => {
  it("omits the sponsor slot when NEXT_PUBLIC_SPONSORSHIPS_ENABLED is off", () => {
    const rendered = renderPathSemanal(BASE_ISSUE, { now: NOW, env: {} });
    expect(rendered.hasSponsor).toBe(false);
    expect(rendered.text).not.toContain("Patrocinado");
    expect(rendered.html).not.toContain("Patrocinado");
    expect(rendered.html).not.toContain("<img");
  });

  it("renders a clearly labelled Patrocinado block with rel=sponsored when enabled and active", () => {
    const rendered = renderPathSemanal(BASE_ISSUE, {
      now: NOW,
      env: { NEXT_PUBLIC_SPONSORSHIPS_ENABLED: "true" },
    });
    expect(rendered.hasSponsor).toBe(true);
    expect(rendered.text).toContain("[Patrocinado] Firma Colaboradora");
    expect(rendered.text).toContain("https://pathcareers.app/legal/patrocinio");
    expect(rendered.html).toContain("Patrocinado (Firma Colaboradora)");
    expect(rendered.html).toContain('rel="sponsored noopener noreferrer"');
    expect(rendered.html).not.toContain("<img");
  });

  it("suppresses expired or non-HTTPS sponsors even when the flag is on", () => {
    const env = { NEXT_PUBLIC_SPONSORSHIPS_ENABLED: "true" };
    expect(
      isSponsorActive(
        {
          ...BASE_ISSUE.sponsor!,
          expiresAt: "2027-09-10T00:00:00Z",
        },
        { now: NOW, env },
      ),
    ).toBe(false);

    expect(
      isSponsorActive(
        {
          ...BASE_ISSUE.sponsor!,
          href: "http://example.com/insecure",
        },
        { now: NOW, env },
      ),
    ).toBe(false);
  });
});
