import { describe, expect, it } from "vitest";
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
  it("sends the production domain and its www alias to the canonical origin", () => {
    const host = new URL(SITE.url).hostname;
    expect(authOrigin(`https://${host}`)).toBe(SITE.url);
    expect(authOrigin(`https://www.${host}`)).toBe(SITE.url);
  });

  it("keeps previews and localhost on their own origin", () => {
    expect(authOrigin("http://localhost:3000")).toBe("http://localhost:3000");
    expect(authOrigin("https://path-git-main-team.vercel.app")).toBe(
      "https://path-git-main-team.vercel.app",
    );
  });

  it("falls back to the canonical origin on garbage", () => {
    expect(authOrigin("not a url")).toBe(SITE.url);
  });
});
