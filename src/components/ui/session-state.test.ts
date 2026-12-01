import { describe, expect, it } from "vitest";
import { hasSessionCookie, SESSION_SCRIPT } from "./session-state";

describe("hasSessionCookie", () => {
  it("is true for the Supabase auth cookie, whole or split in chunks", () => {
    expect(hasSessionCookie("sb-abcd-auth-token=base64-xyz")).toBe(true);
    expect(hasSessionCookie("a=1; sb-abcd-auth-token.0=aaa; sb-abcd-auth-token.1=bbb")).toBe(true);
  });

  it("is false without it", () => {
    expect(hasSessionCookie("")).toBe(false);
    expect(hasSessionCookie("theme=light; other=1")).toBe(false);
  });

  it("ignores the PKCE helper cookie that exists before sign-in finishes", () => {
    expect(hasSessionCookie("sb-abcd-auth-token-code-verifier=abc")).toBe(false);
  });

  it("does not match a cookie that only contains the name in its value", () => {
    expect(hasSessionCookie("x=sb-abcd-auth-token=1")).toBe(false);
  });
});

describe("SESSION_SCRIPT", () => {
  it("is a self-contained snippet that sets html[data-session] from document.cookie", () => {
    expect(SESSION_SCRIPT).toContain("data-session");
    expect(SESSION_SCRIPT).toContain("document.cookie");
    const run = (cookie: string) => {
      const attrs: Record<string, string> = {};
      const fake = {
        document: {
          cookie,
          documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) },
        },
      };
      new Function("document", SESSION_SCRIPT)(fake.document);
      return attrs["data-session"];
    };
    expect(run("sb-abcd-auth-token=1")).toBe("in");
    expect(run("sb-abcd-auth-token-code-verifier=1")).toBe("out");
    expect(run("")).toBe("out");
  });
});
