import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const { getAdminSessionMock, createClientMock } = vi.hoisted(() => ({
  getAdminSessionMock: vi.fn(),
  createClientMock: vi.fn(),
}));

vi.mock("@/lib/admin/session", () => ({
  getAdminSession: getAdminSessionMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

import { requireAdminJsonMutation, requireSignedInSupabase } from "./api";

function makeJsonRequest(
  body: unknown,
  headers: Record<string, string> = {
    "content-type": "application/json",
    origin: "http://localhost",
    "sec-fetch-site": "same-origin",
  },
) {
  return new Request("http://localhost/api/admin/test", {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("requireAdminJsonMutation", () => {
  beforeEach(() => {
    getAdminSessionMock.mockReset();
    createClientMock.mockReset();
  });

  it.each([
    ["unconfigured", 503],
    ["unauthenticated", 401],
    ["mfa_required", 403],
    ["forbidden", 403],
  ] as const)(
    "maps session failure reason %s to HTTP %i with private headers",
    async (reason, expectedStatus) => {
      getAdminSessionMock.mockResolvedValue({ ok: false, reason });

      const result = await requireAdminJsonMutation(makeJsonRequest({ ok: true }), ["owner"]);

      expect(getAdminSessionMock).toHaveBeenCalledWith(["owner"]);
      expect(result.ok).toBe(false);
      if (result.ok) return;

      expect(result.response.status).toBe(expectedStatus);
      expect(result.response.headers.get("cache-control")).toBe("no-store");
      expect(result.response.headers.get("referrer-policy")).toBe("no-referrer");
      expect(await result.response.json()).toEqual({
        ok: false,
        error: "Acceso denegado.",
        reason,
      });
    },
  );

  it("returns the readJsonObject failure response with private headers when the request is invalid", async () => {
    getAdminSessionMock.mockResolvedValue({
      ok: true,
      userId: "admin-1",
      email: "admin@example.test",
      role: "owner",
      supabase: {} as SupabaseClient,
    });

    const badOrigin = await requireAdminJsonMutation(
      makeJsonRequest(
        { enabled: true },
        {
          "content-type": "application/json",
          origin: "https://untrusted.example",
        },
      ),
      ["owner"],
    );
    expect(badOrigin.ok).toBe(false);
    if (!badOrigin.ok) {
      expect(badOrigin.response.status).toBe(403);
      expect(badOrigin.response.headers.get("cache-control")).toBe("no-store");
      expect(badOrigin.response.headers.get("referrer-policy")).toBe("no-referrer");
    }

    const badType = await requireAdminJsonMutation(
      makeJsonRequest(
        { enabled: true },
        {
          "content-type": "text/plain",
          origin: "http://localhost",
          "sec-fetch-site": "same-origin",
        },
      ),
      ["owner"],
    );
    expect(badType.ok).toBe(false);
    if (!badType.ok) {
      expect(badType.response.status).toBe(415);
      expect(badType.response.headers.get("cache-control")).toBe("no-store");
      expect(badType.response.headers.get("referrer-policy")).toBe("no-referrer");
    }

    const badJson = await requireAdminJsonMutation(makeJsonRequest("{invalid"), ["owner"]);
    expect(badJson.ok).toBe(false);
    if (!badJson.ok) {
      expect(badJson.response.status).toBe(400);
      expect(badJson.response.headers.get("cache-control")).toBe("no-store");
      expect(badJson.response.headers.get("referrer-policy")).toBe("no-referrer");
    }
  });

  it("returns the verified admin session and parsed JSON body on success", async () => {
    const mockSession = {
      ok: true as const,
      userId: "admin-1",
      email: "admin@example.test",
      role: "moderator" as const,
      supabase: {} as SupabaseClient,
    };
    getAdminSessionMock.mockResolvedValue(mockSession);

    const result = await requireAdminJsonMutation(makeJsonRequest({ action: "hide" }), [
      "owner",
      "moderator",
    ]);

    expect(getAdminSessionMock).toHaveBeenCalledWith(["owner", "moderator"]);
    expect(result).toEqual({
      ok: true,
      session: mockSession,
      body: { action: "hide" },
    });
  });
});

describe("requireSignedInSupabase", () => {
  beforeEach(() => {
    getAdminSessionMock.mockReset();
    createClientMock.mockReset();
  });

  it("returns 503 with private headers when Supabase is unconfigured", async () => {
    createClientMock.mockResolvedValue(null);

    const result = await requireSignedInSupabase();

    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(result.response.status).toBe(503);
    expect(result.response.headers.get("cache-control")).toBe("no-store");
    expect(result.response.headers.get("referrer-policy")).toBe("no-referrer");
    expect(await result.response.json()).toEqual({
      ok: false,
      error: "El servicio de acceso no está disponible en este entorno.",
    });
  });

  it("returns 401 with private headers when getUser fails or returns no user", async () => {
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      },
    });

    const missingUser = await requireSignedInSupabase();
    expect(missingUser.ok).toBe(false);
    if (!missingUser.ok) {
      expect(missingUser.response.status).toBe(401);
      expect(missingUser.response.headers.get("cache-control")).toBe("no-store");
      expect(missingUser.response.headers.get("referrer-policy")).toBe("no-referrer");
      expect(await missingUser.response.json()).toEqual({
        ok: false,
        error: "Tu sesión ha caducado. Vuelve a iniciar sesión para continuar.",
      });
    }

    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "u-1" } },
          error: { message: "Auth session missing" },
        }),
      },
    });

    const erroredUser = await requireSignedInSupabase();
    expect(erroredUser.ok).toBe(false);
    if (!erroredUser.ok) {
      expect(erroredUser.response.status).toBe(401);
      expect(erroredUser.response.headers.get("cache-control")).toBe("no-store");
      expect(erroredUser.response.headers.get("referrer-policy")).toBe("no-referrer");
    }
  });

  it("returns the Supabase client and signed-in user on success", async () => {
    const user = { id: "u-1", email: "admin@example.test" };
    const supabase = {
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user }, error: null }),
      },
    };
    createClientMock.mockResolvedValue(supabase);

    const result = await requireSignedInSupabase();

    expect(result).toEqual({
      ok: true,
      supabase,
      user,
    });
  });
});
