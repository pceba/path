import { describe, expect, it } from "vitest";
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
} from "./types";

describe("admin Spanish label formatters", () => {
  it("maps known admin roles, industries, environments, reports, moderation actions, and audit keys", () => {
    expect(formatAdminRole("owner")).toBe("Propietario");
    expect(formatAdminRole("editor")).toBe("Editor");
    expect(formatAdminRole("moderator")).toBe("Moderador");
    expect(formatAdminRole("support")).toBe("Soporte");
    expect(formatAdminRole("service")).toBe("Sistema");

    expect(formatIndustrySlug("banca-de-inversion")).toBe("Banca de inversión");
    expect(formatFlagEnvironment("production")).toBe("Producción");

    expect(formatReportTargetType("practice_profile")).toBe("Perfil de práctica");
    expect(formatReportCategory("minor_safety")).toBe("Seguridad de menores");
    expect(formatReportStatus("open")).toBe("Abierto");

    expect(formatModerationAction("hide")).toBe("Ocultar contenido");
    expect(formatModerationAction("restrict_user")).toBe("Restringir usuario");

    expect(formatAuditTargetTable("submissions")).toBe("Envío");
    expect(formatAuditTargetTable("feature_flags")).toBe("Indicador de funcionalidad");
    expect(formatAuditTargetTable("moderation_actions")).toBe("Moderación DSA");

    expect(formatAuditAction("submission.approved")).toBe("Envío aprobado");
    expect(formatAuditAction("flag.update")).toBe("Indicador actualizado");
  });

  it("formats unknown keys safely without throwing or exposing raw snake/dot notation", () => {
    expect(formatAdminRole("custom_role")).toBe("Custom role");
    expect(formatAuditAction("custom.event_triggered")).toBe("Custom event triggered");
    expect(formatAuditTargetTable("new_table")).toBe("New table");
    expect(formatReportCategory("   ")).toBe("-");
    expect(formatAuditTargetTable("toString")).toBe("ToString");
  });
});
