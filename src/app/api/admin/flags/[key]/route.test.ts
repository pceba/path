import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const { getAdminSessionMock, revalidateTagMock } = vi.hoisted(() => ({
  getAdminSessionMock: vi.fn(),
  revalidateTagMock: vi.fn(),
}));

vi.mock("@/lib/admin/session", () => ({
  getAdminSession: getAdminSessionMock,
}));

vi.mock("next/cache", () => ({
  revalidateTag: revalidateTagMock,
  unstable_cache: vi.fn((cb) => cb),
}));

import { COMMUNITY_FLAGS_CACHE_TAG } from "@/lib/community/flags";
import { PATCH } from "./route";

function createMockSupabase(result: { data: Record<string, unknown> | null; error: unknown }) {
  return {
    from: vi.fn(() => ({
      update: vi.fn(() => ({
        eq: vi.fn(() => ({
          select: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue(result),
          })),
        })),
      })),
    })),
  } as unknown as SupabaseClient;
}

function makePatchRequest(body: Record<string, unknown>) {
  return new Request("http://localhost/api/admin/flags/community_questions", {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost",
      "sec-fetch-site": "same-origin",
    },
    body: JSON.stringify(body),
  });
}

describe("PATCH /api/admin/flags/[key]", () => {
  beforeEach(() => {
    getAdminSessionMock.mockReset();
    revalidateTagMock.mockReset();
  });

  it("revalidates community-feature-flags with { expire: 0 } after a successful update", async () => {
    const updatedFlag = {
      key: "community_questions",
      enabled: true,
      environments: ["production"],
      note: "Enabled for beta",
      updated_by: "owner-1",
      updated_at: "2026-12-30T12:00:00.000Z",
    };
    getAdminSessionMock.mockResolvedValue({
      ok: true,
      userId: "owner-1",
      email: "owner@example.test",
      role: "owner",
      supabase: createMockSupabase({ data: updatedFlag, error: null }),
    });

    const res = await PATCH(makePatchRequest({ enabled: true, note: "Enabled for beta" }), {
      params: Promise.resolve({ key: "community_questions" }),
    });

    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; flag: typeof updatedFlag };
    expect(json).toEqual({ ok: true, flag: updatedFlag });
    expect(revalidateTagMock).toHaveBeenCalledTimes(1);
    expect(revalidateTagMock).toHaveBeenCalledWith(COMMUNITY_FLAGS_CACHE_TAG, { expire: 0 });
  });

  it("skips revalidateTag when the database update fails (500)", async () => {
    getAdminSessionMock.mockResolvedValue({
      ok: true,
      userId: "owner-1",
      email: "owner@example.test",
      role: "owner",
      supabase: createMockSupabase({ data: null, error: { message: "db error" } }),
    });

    const res = await PATCH(makePatchRequest({ enabled: false }), {
      params: Promise.resolve({ key: "community_questions" }),
    });

    expect(res.status).toBe(500);
    await expect(res.json()).resolves.toMatchObject({
      ok: false,
      error: "No se pudo actualizar el indicador.",
    });
    expect(revalidateTagMock).not.toHaveBeenCalled();
  });

  it("skips revalidateTag when the flag is not found (404)", async () => {
    getAdminSessionMock.mockResolvedValue({
      ok: true,
      userId: "owner-1",
      email: "owner@example.test",
      role: "owner",
      supabase: createMockSupabase({ data: null, error: null }),
    });

    const res = await PATCH(makePatchRequest({ enabled: false }), {
      params: Promise.resolve({ key: "community_questions" }),
    });

    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toMatchObject({
      ok: false,
      error: "Indicador no encontrado.",
    });
    expect(revalidateTagMock).not.toHaveBeenCalled();
  });

  it("skips revalidateTag on invalid key (400) or unauthorized session (401)", async () => {
    const invalidRes = await PATCH(makePatchRequest({ enabled: true }), {
      params: Promise.resolve({ key: "INVALID KEY!" }),
    });
    expect(invalidRes.status).toBe(400);
    await expect(invalidRes.json()).resolves.toMatchObject({
      ok: false,
      error: "Clave de indicador no válida.",
    });
    expect(revalidateTagMock).not.toHaveBeenCalled();

    getAdminSessionMock.mockResolvedValue({ ok: false, reason: "unauthenticated" });
    const unauthRes = await PATCH(makePatchRequest({ enabled: true }), {
      params: Promise.resolve({ key: "peer_practice" }),
    });
    expect(unauthRes.status).toBe(401);
    expect(revalidateTagMock).not.toHaveBeenCalled();
  });
});
