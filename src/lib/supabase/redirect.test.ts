import { describe, expect, it } from "vitest";
import { sanitizeAuthRedirect } from "./redirect";

describe("sanitizeAuthRedirect", () => {
  it("allows /cuenta and /admin paths and their subpaths", () => {
    expect(sanitizeAuthRedirect("/cuenta")).toBe("/cuenta");
    expect(sanitizeAuthRedirect("/cuenta/alertas")).toBe("/cuenta/alertas");
    expect(sanitizeAuthRedirect("/cuenta/guardados?filtro=1")).toBe("/cuenta/guardados?filtro=1");
    expect(sanitizeAuthRedirect("/admin")).toBe("/admin");
    expect(sanitizeAuthRedirect("/admin/envios?estado=pendiente")).toBe(
      "/admin/envios?estado=pendiente",
    );
  });

  it("rejects open redirects and disallowed path prefixes", () => {
    expect(sanitizeAuthRedirect(null)).toBe("/cuenta");
    expect(sanitizeAuthRedirect(undefined)).toBe("/cuenta");
    expect(sanitizeAuthRedirect("")).toBe("/cuenta");
    expect(sanitizeAuthRedirect("/")).toBe("/cuenta");
    expect(sanitizeAuthRedirect("/ofertas")).toBe("/cuenta");
    expect(sanitizeAuthRedirect("https://evil.example/admin")).toBe("/cuenta");
    expect(sanitizeAuthRedirect("//evil.example/admin")).toBe("/cuenta");
    expect(sanitizeAuthRedirect("/\\evil.example")).toBe("/cuenta");
    expect(sanitizeAuthRedirect("/admin-evil")).toBe("/cuenta");
    expect(sanitizeAuthRedirect("/admin@evil.example")).toBe("/cuenta");
    expect(sanitizeAuthRedirect("/cuenta-other")).toBe("/cuenta");
    expect(sanitizeAuthRedirect("/admin\r\nLocation: https://evil.example")).toBe("/cuenta");
  });
});
