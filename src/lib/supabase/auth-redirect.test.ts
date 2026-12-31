import { describe, expect, it } from "vitest";
import { buildEntrarHref, DEFAULT_AUTH_REDIRECT, sanitizeAuthRedirect } from "./auth-redirect";

describe("sanitizeAuthRedirect", () => {
  it("allows /cuenta, /cuenta/*, /admin, and /admin/*", () => {
    expect(sanitizeAuthRedirect("/cuenta")).toBe("/cuenta");
    expect(sanitizeAuthRedirect("/cuenta/")).toBe("/cuenta/");
    expect(sanitizeAuthRedirect("/cuenta/alertas")).toBe("/cuenta/alertas");
    expect(sanitizeAuthRedirect("/cuenta/guardados?tab=ofertas")).toBe(
      "/cuenta/guardados?tab=ofertas",
    );
    expect(sanitizeAuthRedirect("/admin")).toBe("/admin");
    expect(sanitizeAuthRedirect("/admin/")).toBe("/admin/");
    expect(sanitizeAuthRedirect("/admin/moderacion?estado=abierto")).toBe(
      "/admin/moderacion?estado=abierto",
    );
  });

  it("falls back to /cuenta for missing or non-allowed internal paths", () => {
    expect(sanitizeAuthRedirect(undefined)).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect(null)).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("/")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("/entrar")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("/industrias")).toBe(DEFAULT_AUTH_REDIRECT);
  });

  it("rejects protocol-relative URLs, absolute URLs, backslashes, and control characters", () => {
    expect(sanitizeAuthRedirect("//evil.example")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("//evil.example/admin")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("///evil.example")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("https://evil.example/admin")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("http://evil.example/cuenta")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("javascript:alert(1)")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("/\\evil.example")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("\\\\evil.example")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("/cuenta\\evil")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("/admin\r\nSet-Cookie:a=1")).toBe(DEFAULT_AUTH_REDIRECT);
  });

  it("rejects lookalike prefixes and path-traversal escapes", () => {
    expect(sanitizeAuthRedirect("/admin-evil")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("/administracion")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("/cuenta2")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("/cuenta-extra")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("/cuenta/../evil")).toBe(DEFAULT_AUTH_REDIRECT);
    expect(sanitizeAuthRedirect("/admin/../../evil")).toBe(DEFAULT_AUTH_REDIRECT);
  });
});

describe("buildEntrarHref", () => {
  it("omits next when it is /cuenta or invalid", () => {
    expect(buildEntrarHref()).toBe("/entrar");
    expect(buildEntrarHref({ mode: "entrar", next: "/cuenta" })).toBe("/entrar");
    expect(buildEntrarHref({ mode: "crear", next: "/cuenta" })).toBe("/entrar?modo=crear");
    expect(buildEntrarHref({ mode: "crear", next: "//evil.example" })).toBe("/entrar?modo=crear");
  });

  it("builds confirmation URLs preserving safe next paths", () => {
    expect(buildEntrarHref({ mode: "entrar", enviado: true, next: "/admin" })).toBe(
      "/entrar?enviado=1&next=%2Fadmin",
    );
    expect(buildEntrarHref({ mode: "crear", enviado: true, next: "/cuenta/alertas" })).toBe(
      "/entrar?modo=crear&enviado=1&next=%2Fcuenta%2Falertas",
    );
    expect(buildEntrarHref({ mode: "entrar", enviado: true, next: "/cuenta" })).toBe(
      "/entrar?enviado=1",
    );
  });

  it("builds sign-up and error URLs preserving safe next paths", () => {
    expect(buildEntrarHref({ mode: "crear", next: "/cuenta/alertas" })).toBe(
      "/entrar?modo=crear&next=%2Fcuenta%2Falertas",
    );
    expect(buildEntrarHref({ error: "enlace", next: "/admin" })).toBe(
      "/entrar?error=enlace&next=%2Fadmin",
    );
    expect(buildEntrarHref({ error: "config" })).toBe("/entrar?error=config");
  });
});
