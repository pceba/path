import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClientMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

import { formatManualSecret, mapMfaError, normalizeTotpCode, normalizeTotpQrCode } from "./mfa";
import { getAdminMfaGateState } from "./session";

describe("admin MFA helpers", () => {
  beforeEach(() => {
    createClientMock.mockReset();
  });

  it("normalizes 6-digit TOTP codes and rejects malformed inputs", () => {
    expect(normalizeTotpCode("123456")).toBe("123456");
    expect(normalizeTotpCode(" 123 456 ")).toBe("123456");
    expect(normalizeTotpCode("123-456")).toBe("123456");
    expect(normalizeTotpCode("12345")).toBeNull();
    expect(normalizeTotpCode("1234567")).toBeNull();
    expect(normalizeTotpCode("12a456")).toBeNull();
    expect(normalizeTotpCode(123456)).toBeNull();
  });

  it("normalizes raw UTF-8 SVG QR data URIs into base64 data URIs", () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><rect fill="#000"/></svg>';
    const normalized = normalizeTotpQrCode(`data:image/svg+xml;utf-8,${svg}`);
    expect(normalized.startsWith("data:image/svg+xml;base64,")).toBe(true);
    expect(Buffer.from(normalized.split(",")[1]!, "base64").toString("utf8")).toBe(svg);

    const alreadyBase64 = "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=";
    expect(normalizeTotpQrCode(alreadyBase64)).toBe(alreadyBase64);
  });

  it("formats manual base32 secrets into readable 4-char groups", () => {
    expect(formatManualSecret("jbswy3dpehpk3pxp")).toBe("JBSW Y3DP EHPK 3PXP");
  });

  it("maps MFA errors to plain Spanish copy without internal jargon", () => {
    const expired = mapMfaError({ code: "mfa_challenge_expired" });
    expect(expired).toContain("caducado");
    expect(expired.toLowerCase()).not.toContain("aal2");

    const invalid = mapMfaError({ code: "mfa_verification_failed", status: 422 });
    expect(invalid).toContain("no es válido");
    expect(invalid.toLowerCase()).not.toContain("totp");

    const limited = mapMfaError({ status: 429 });
    expect(limited).toContain("demasiados intentos");

    const missing = mapMfaError({ code: "mfa_factor_not_found" });
    expect(missing).toContain("código QR nuevo");
  });

  it("detects verified TOTP factors vs missing factors in getAdminMfaGateState", async () => {
    createClientMock.mockResolvedValueOnce({
      auth: {
        mfa: {
          listFactors: vi.fn().mockResolvedValue({
            data: {
              all: [{ id: "fac-1", factor_type: "totp", status: "verified" }],
              totp: [{ id: "fac-1", factor_type: "totp", status: "verified" }],
            },
            error: null,
          }),
        },
      },
    });
    expect(await getAdminMfaGateState()).toEqual({ mode: "verify", factorId: "fac-1" });

    createClientMock.mockResolvedValueOnce({
      auth: {
        mfa: {
          listFactors: vi.fn().mockResolvedValue({
            data: {
              all: [{ id: "fac-stale", factor_type: "totp", status: "unverified" }],
              totp: [],
            },
            error: null,
          }),
        },
      },
    });
    expect(await getAdminMfaGateState()).toEqual({ mode: "enroll", factorId: null });
  });
});
