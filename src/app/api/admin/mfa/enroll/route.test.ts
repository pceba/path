import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClientMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

import { POST } from "./route";

function makeRequest(headers: Record<string, string> = {}) {
  return new NextRequest("https://path.example/api/admin/mfa/enroll", {
    method: "POST",
    headers: {
      origin: "https://path.example",
      "content-type": "application/json",
      ...headers,
    },
  });
}

describe("POST /api/admin/mfa/enroll", () => {
  beforeEach(() => {
    createClientMock.mockReset();
  });

  it("rejects cross-origin requests with 403 before touching Supabase", async () => {
    const res = await POST(
      makeRequest({
        origin: "https://untrusted.example",
        "sec-fetch-site": "cross-site",
      }),
    );
    expect(res.status).toBe(403);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it("rejects non-JSON Content-Type requests with 415 before touching Supabase", async () => {
    const res = await POST(makeRequest({ "content-type": "text/plain" }));
    expect(res.status).toBe(415);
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

    const res = await POST(makeRequest());
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
  });

  it("returns 403 when the signed-in user does not hold an admin role", async () => {
    const listFactors = vi.fn();
    const rpc = vi.fn().mockResolvedValue({ data: false, error: null });
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u-non-admin" } }, error: null }),
        mfa: { listFactors },
      },
      rpc,
    });

    const res = await POST(makeRequest());
    expect(res.status).toBe(403);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(rpc).toHaveBeenCalledWith("has_admin_role");
    expect(listFactors).not.toHaveBeenCalled();
  });

  it("returns 500 when the admin role check fails", async () => {
    const listFactors = vi.fn();
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u-1" } }, error: null }),
        mfa: { listFactors },
      },
      rpc: vi.fn().mockResolvedValue({ data: null, error: { message: "db error" } }),
    });

    const res = await POST(makeRequest());
    expect(res.status).toBe(500);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(listFactors).not.toHaveBeenCalled();
  });

  it("returns verify mode if a verified TOTP factor already exists", async () => {
    const enroll = vi.fn();
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u-1" } }, error: null }),
        mfa: {
          listFactors: vi.fn().mockResolvedValue({
            data: {
              all: [
                {
                  id: "00000000-0000-4000-8000-000000000001",
                  factor_type: "totp",
                  status: "verified",
                },
              ],
              totp: [
                {
                  id: "00000000-0000-4000-8000-000000000001",
                  factor_type: "totp",
                  status: "verified",
                },
              ],
            },
            error: null,
          }),
          enroll,
        },
      },
      rpc: vi.fn().mockResolvedValue({ data: true, error: null }),
    });

    const res = await POST(makeRequest());
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(await res.json()).toEqual({
      ok: true,
      mode: "verify",
      factorId: "00000000-0000-4000-8000-000000000001",
    });
    expect(enroll).not.toHaveBeenCalled();
  });

  it("cleans up stale unverified TOTP factors before enrolling a fresh factor", async () => {
    const unenroll = vi.fn().mockResolvedValue({ data: { id: "stale-1" }, error: null });
    const enroll = vi.fn().mockResolvedValue({
      data: {
        id: "00000000-0000-4000-8000-000000000099",
        type: "totp",
        totp: {
          qr_code:
            'data:image/svg+xml;utf-8,<svg xmlns="http://www.w3.org/2000/svg"><rect fill="#000"/></svg>',
          secret: "JBSWY3DPEHPK3PXP",
          uri: "otpauth://totp/Path:admin?secret=JBSWY3DPEHPK3PXP",
        },
      },
      error: null,
    });

    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: "u-1" } }, error: null }),
        mfa: {
          listFactors: vi.fn().mockResolvedValue({
            data: {
              all: [
                { id: "stale-1", factor_type: "totp", status: "unverified" },
                { id: "stale-2", factor_type: "totp", status: "unverified" },
              ],
              totp: [],
            },
            error: null,
          }),
          unenroll,
          enroll,
        },
      },
      rpc: vi.fn().mockResolvedValue({ data: true, error: null }),
    });

    const res = await POST(makeRequest());
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(unenroll).toHaveBeenCalledTimes(2);
    expect(unenroll).toHaveBeenNthCalledWith(1, { factorId: "stale-1" });
    expect(unenroll).toHaveBeenNthCalledWith(2, { factorId: "stale-2" });
    expect(enroll).toHaveBeenCalledWith({
      factorType: "totp",
      friendlyName: "Path Admin",
      issuer: "Path",
    });

    const body = (await res.json()) as {
      ok: boolean;
      mode: string;
      factorId: string;
      qrCode: string;
      secret: string;
    };
    expect(body.ok).toBe(true);
    expect(body.mode).toBe("enroll");
    expect(body.factorId).toBe("00000000-0000-4000-8000-000000000099");
    expect(body.qrCode.startsWith("data:image/svg+xml;base64,")).toBe(true);
    expect(body.secret).toBe("JBSWY3DPEHPK3PXP");
  });
});
