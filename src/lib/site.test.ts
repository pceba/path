import { afterEach, describe, expect, it, vi } from "vitest";
import { SITE, authOrigin } from "./site";

describe("SITE", () => {
  it("is Spanish-first and 16+", () => {
    expect(SITE.locale).toBe("es");
    expect(SITE.minAge).toBe(16);
  });

  it("has a canonical origin without a trailing slash", () => {
    expect(SITE.url).toMatch(/^https:\/\/[^/]+$/);
  });
});

describe("authOrigin", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sends the production domain and its www alias to the canonical origin", () => {
    const host = new URL(SITE.url).hostname;
    expect(authOrigin(`https://${host}`)).toBe(SITE.url);
    expect(authOrigin(`https://www.${host}`)).toBe(SITE.url);
  });

  it("allows localhost and 127.0.0.1 in non-production environments", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(authOrigin("http://localhost:3000")).toBe("http://localhost:3000");
    expect(authOrigin("https://localhost:3000")).toBe("https://localhost:3000");
    expect(authOrigin("http://127.0.0.1:4321")).toBe("http://127.0.0.1:4321");
  });

  it("rejects localhost in production unless explicitly allowlisted", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(authOrigin("http://localhost:3000")).toBe(SITE.url);
    expect(authOrigin("http://127.0.0.1:3000")).toBe(SITE.url);

    vi.stubEnv("ALLOWED_AUTH_ORIGINS", "http://127.0.0.1:3000");
    expect(authOrigin("http://127.0.0.1:3000")).toBe("http://127.0.0.1:3000");
    expect(authOrigin("http://localhost:3000")).toBe(SITE.url);
  });

  it("allows configured VERCEL_URL and ALLOWED_AUTH_ORIGINS preview origins", () => {
    vi.stubEnv("VERCEL_URL", "path-git-main-team.vercel.app");
    expect(authOrigin("https://path-git-main-team.vercel.app")).toBe(
      "https://path-git-main-team.vercel.app",
    );
    expect(authOrigin("https://other-preview.vercel.app")).toBe(SITE.url);

    vi.stubEnv(
      "ALLOWED_AUTH_ORIGINS",
      "https://staging.pathcareers.app/, https://preview.example.org, http://insecure.example, not-a-url",
    );
    expect(authOrigin("https://staging.pathcareers.app")).toBe("https://staging.pathcareers.app");
    expect(authOrigin("https://preview.example.org")).toBe("https://preview.example.org");
    expect(authOrigin("http://insecure.example")).toBe(SITE.url);
  });

  it("falls back to the canonical origin for untrusted origins, disallowed schemes, and subdomains", () => {
    const host = new URL(SITE.url).hostname;
    expect(authOrigin("https://untrusted.example")).toBe(SITE.url);
    expect(authOrigin("http://untrusted.example")).toBe(SITE.url);
    expect(authOrigin("javascript:alert(1)")).toBe(SITE.url);
    expect(authOrigin("data:text/html,<script>alert(1)</script>")).toBe(SITE.url);
    expect(authOrigin(`https://evil.${host}`)).toBe(SITE.url);
    expect(authOrigin(`https://${host}.evil.example`)).toBe(SITE.url);
    expect(authOrigin(`http://${host}`)).toBe(SITE.url);
    expect(authOrigin("")).toBe(SITE.url);
    expect(authOrigin("not a url")).toBe(SITE.url);
  });
});
