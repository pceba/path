import { describe, expect, it } from "vitest";
import { isPrefetch } from "./prefetch";

describe("isPrefetch", () => {
  it("returns false for standard requests without prefetch headers", () => {
    expect(isPrefetch(new Headers())).toBe(false);
    expect(
      isPrefetch(
        new Headers({
          accept: "text/html",
          "user-agent": "Mozilla/5.0",
        }),
      ),
    ).toBe(false);
  });

  it("returns false for non-prefetch purpose and sec-purpose values", () => {
    expect(isPrefetch(new Headers({ purpose: "preview" }))).toBe(false);
    expect(isPrefetch(new Headers({ "sec-purpose": "prerender" }))).toBe(false);
    expect(isPrefetch(new Headers({ purpose: "", "sec-purpose": "" }))).toBe(false);
  });

  it("matches lowercase and mixed-case purpose values", () => {
    expect(isPrefetch(new Headers({ purpose: "prefetch" }))).toBe(true);
    expect(isPrefetch(new Headers({ purpose: "Prefetch" }))).toBe(true);
    expect(isPrefetch(new Headers({ purpose: "PREFETCH" }))).toBe(true);
  });

  it("matches lowercase and mixed-case sec-purpose values", () => {
    expect(isPrefetch(new Headers({ "sec-purpose": "prefetch" }))).toBe(true);
    expect(isPrefetch(new Headers({ "sec-purpose": "Prefetch" }))).toBe(true);
    expect(isPrefetch(new Headers({ "sec-purpose": "PREFETCH" }))).toBe(true);
  });

  it("matches composite purpose and sec-purpose header values", () => {
    expect(isPrefetch(new Headers({ "sec-purpose": "prefetch;prerender" }))).toBe(true);
    expect(isPrefetch(new Headers({ "sec-purpose": "prefetch;anonymous-client-ip" }))).toBe(true);
    expect(isPrefetch(new Headers({ "sec-purpose": "Prerender; Prefetch" }))).toBe(true);
    expect(isPrefetch(new Headers({ purpose: "prefetch;prerender" }))).toBe(true);
  });

  it("matches next-router-prefetch by header presence, including empty values", () => {
    expect(isPrefetch(new Headers({ "next-router-prefetch": "1" }))).toBe(true);
    expect(isPrefetch(new Headers({ "next-router-prefetch": "" }))).toBe(true);
  });

  it("accepts a minimal Pick<Headers, 'get' | 'has'> implementation", () => {
    const map = new Map<string, string>([["sec-purpose", "prefetch;prerender"]]);
    const minimalHeaders: Pick<Headers, "get" | "has"> = {
      get: (name) => map.get(name.toLowerCase()) ?? null,
      has: (name) => map.has(name.toLowerCase()),
    };

    expect(isPrefetch(minimalHeaders)).toBe(true);
  });
});
