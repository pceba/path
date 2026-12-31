import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const { getAdminSessionMock } = vi.hoisted(() => ({
  getAdminSessionMock: vi.fn(),
}));

vi.mock("@/lib/admin/session", () => ({
  getAdminSession: getAdminSessionMock,
}));

import { PATCH } from "./route";

const SUBMISSION_ID = "00000000-0000-4000-8000-000000000041";
const EDITOR_ID = "00000000-0000-4000-8000-000000000099";

function createMockSupabase(storedNote: string | null = "Nota previa guardada") {
  let capturedPatch: Record<string, unknown> | null = null;

  const supabase = {
    from() {
      return {
        update(payload: Record<string, unknown>) {
          capturedPatch = payload;
          return {
            eq() {
              return {
                select() {
                  return {
                    async maybeSingle() {
                      return {
                        data: {
                          id: SUBMISSION_ID,
                          status: payload.status,
                          review_note: "review_note" in payload ? payload.review_note : storedNote,
                          reviewed_at: payload.reviewed_at,
                          updated_at: payload.updated_at,
                        },
                        error: null,
                      };
                    },
                  };
                },
              };
            },
          };
        },
      };
    },
  };

  return {
    supabase: supabase as unknown as SupabaseClient,
    getCapturedPatch: () => capturedPatch,
  };
}

function makeRequest(body: Record<string, unknown>) {
  return new Request(`http://localhost/api/admin/submissions/${SUBMISSION_ID}`, {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost",
      "sec-fetch-site": "same-origin",
    },
    body: JSON.stringify(body),
  });
}

describe("PATCH /api/admin/submissions/[id]", () => {
  beforeEach(() => {
    getAdminSessionMock.mockReset();
  });

  it("preserves the stored review_note when reviewNote is omitted from the request", async () => {
    const { supabase, getCapturedPatch } = createMockSupabase("Nota previa guardada");
    getAdminSessionMock.mockResolvedValue({
      ok: true,
      userId: EDITOR_ID,
      email: "editor@example.test",
      role: "editor",
      supabase,
    });

    const res = await PATCH(makeRequest({ status: "approved" }), {
      params: Promise.resolve({ id: SUBMISSION_ID }),
    });

    expect(res.status).toBe(200);
    const patch = getCapturedPatch();
    expect(patch).not.toBeNull();
    expect(patch?.status).toBe("approved");
    expect("review_note" in (patch ?? {})).toBe(false);

    const json = (await res.json()) as {
      ok: boolean;
      submission: { status: string; review_note: string | null };
    };
    expect(json.ok).toBe(true);
    expect(json.submission.review_note).toBe("Nota previa guardada");
  });

  it("clears review_note to null when an explicit empty string is provided", async () => {
    const { supabase, getCapturedPatch } = createMockSupabase("Nota previa guardada");
    getAdminSessionMock.mockResolvedValue({
      ok: true,
      userId: EDITOR_ID,
      email: "editor@example.test",
      role: "editor",
      supabase,
    });

    const res = await PATCH(makeRequest({ status: "archived", reviewNote: "" }), {
      params: Promise.resolve({ id: SUBMISSION_ID }),
    });

    expect(res.status).toBe(200);
    const patch = getCapturedPatch();
    expect(patch?.status).toBe("archived");
    expect("review_note" in (patch ?? {})).toBe(true);
    expect(patch?.review_note).toBeNull();
  });

  it("persists trimmed review_note when provided", async () => {
    const { supabase, getCapturedPatch } = createMockSupabase(null);
    getAdminSessionMock.mockResolvedValue({
      ok: true,
      userId: EDITOR_ID,
      email: "editor@example.test",
      role: "editor",
      supabase,
    });

    const res = await PATCH(
      makeRequest({ status: "rejected", reviewNote: "  Duplicado de otro envío.  " }),
      { params: Promise.resolve({ id: SUBMISSION_ID }) },
    );

    expect(res.status).toBe(200);
    expect(getCapturedPatch()?.review_note).toBe("Duplicado de otro envío.");
  });

  it("returns 400 when rejecting without a reviewNote", async () => {
    const { supabase, getCapturedPatch } = createMockSupabase("Nota previa");
    getAdminSessionMock.mockResolvedValue({
      ok: true,
      userId: EDITOR_ID,
      email: "editor@example.test",
      role: "editor",
      supabase,
    });

    const res = await PATCH(makeRequest({ status: "rejected" }), {
      params: Promise.resolve({ id: SUBMISSION_ID }),
    });

    expect(res.status).toBe(400);
    expect(getCapturedPatch()).toBeNull();
  });
});
