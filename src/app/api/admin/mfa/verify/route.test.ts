import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClientMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

import { POST } from "./route";

const FACTOR_ID = "00000000-0000-4000-8000-000000000042";

function makeRequest(body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest("https://path.example/api/admin/mfa/verify", {
    method: "POST",
    headers: {
      origin: "https://path.example",
      "content-type": "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/admin/mfa/verify", () => {
  beforeEach(() => {
    createClientMock.mockReset();
  });

  it("rejects cross-origin requests with 403 before touching Supabase", async () => {
    const res = await POST(
      makeRequest(
        { factorId: FACTOR_ID, code: "123456" },
        { origin: "https://untrusted.example", "sec-fetch-site": "cross-site" },
      ),
    );
    expect(res.status).toBe(403);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it("rejects non-JSON Content-Type requests with 415 before touching Supabase", async () => {
    const res = await POST(
      makeRequest({ factorId: FACTOR_ID, code: "123456" }, { "content-type": "text/plain" }),
    );
    expect(res.status).toBe(415);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it("rejects JSON arrays with 400", async () => {
    const res = await POST(makeRequest([FACTOR_ID, "123456"]));
    expect(res.status).toBe(400);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it("returns 401 when the user is not signed in", async () => {
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      },
    });

    const res = await POST(makeRequest({ factorId: FACTOR_ID, code: "123456" }));
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
  });

  it("returns 403 when the signed-in user does not hold an admin role", async () => {
    const challengeAndVerify = vi.fn();
    const rpc = vi.fn().mockResolvedValue({ data: false, error: null });
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u-non-admin" } }, error: null }),
        mfa: { challengeAndVerify },
      },
      rpc,
    });

    const res = await POST(makeRequest({ factorId: FACTOR_ID, code: "123456" }));
    expect(res.status).toBe(403);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(rpc).toHaveBeenCalledWith("has_admin_role");
    expect(challengeAndVerify).not.toHaveBeenCalled();
  });

  it("returns 500 when the admin role check fails", async () => {
    const challengeAndVerify = vi.fn();
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u-1" } }, error: null }),
        mfa: { challengeAndVerify },
      },
      rpc: vi.fn().mockResolvedValue({ data: null, error: { message: "db error" } }),
    });

    const res = await POST(makeRequest({ factorId: FACTOR_ID, code: "123456" }));
    expect(res.status).toBe(500);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(challengeAndVerify).not.toHaveBeenCalled();
  });

  it("rejects malformed codes with an actionable Spanish message", async () => {
    const challengeAndVerify = vi.fn();
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u-1" } }, error: null }),
        mfa: { challengeAndVerify },
      },
      rpc: vi.fn().mockResolvedValue({ data: true, error: null }),
    });

    const res = await POST(makeRequest({ factorId: FACTOR_ID, code: "12ab" }));
    expect(res.status).toBe(400);
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    const body = (await res.json()) as { ok: boolean; error: string };
    expect(body.ok).toBe(false);
    expect(body.error).toContain("6 dígitos");
    expect(challengeAndVerify).not.toHaveBeenCalled();
  });

  it("verifies a valid 6-digit code via challengeAndVerify and returns 200", async () => {
    const challengeAndVerify = vi.fn().mockResolvedValue({ data: {}, error: null });
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u-1" } }, error: null }),
        mfa: { challengeAndVerify },
      },
      rpc: vi.fn().mockResolvedValue({ data: true, error: null }),
    });

    const res = await POST(makeRequest({ factorId: FACTOR_ID, code: "123 456" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(challengeAndVerify).toHaveBeenCalledWith({
      factorId: FACTOR_ID,
      code: "123456",
    });
    expect(await res.json()).toEqual({ ok: true });
  });

  it("maps expired or invalid Supabase MFA errors to Spanish copy", async () => {
    const challengeAndVerify = vi.fn().mockResolvedValue({
      data: null,
      error: { code: "mfa_verification_failed", status: 422, message: "Invalid TOTP code" },
    });
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u-1" } }, error: null }),
        mfa: { challengeAndVerify },
      },
      rpc: vi.fn().mockResolvedValue({ data: true, error: null }),
    });

    const res = await POST(makeRequest({ factorId: FACTOR_ID, code: "000000" }));
    expect(res.status).toBe(400);
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    const body = (await res.json()) as { ok: boolean; error: string };
    expect(body.ok).toBe(false);
    expect(body.error).toContain("no es válido");
    expect(body.error.toLowerCase()).not.toContain("totp");
    expect(body.error.toLowerCase()).not.toContain("aal2");
  });
});
