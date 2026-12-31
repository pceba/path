import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const { createClientMock, isCommunityFlagEnabledMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  isCommunityFlagEnabledMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/community/flags", () => ({
  isCommunityFlagEnabled: isCommunityFlagEnabledMock,
}));

import { POST } from "./route";

const SENDER_ID = "11111111-1111-4111-8111-111111111111";
const RECIPIENT_ID = "22222222-2222-4222-8222-222222222222";

interface MockRecipientProfile {
  user_id: string;
  active: boolean;
  status: "visible" | "hidden" | "removed";
  isAdultDeclared: boolean;
}

function createRequestsSupabaseMock(options: {
  senderId?: string | null;
  recipientProfiles?: MockRecipientProfile[];
  recipientSelectError?: { code?: string; message: string } | null;
  insertError?: { code?: string; message: string } | null;
}) {
  const profileFilters: Array<{ column: string; value: unknown }> = [];
  const inserts: Array<Record<string, unknown>> = [];

  const supabase = {
    auth: {
      async getUser() {
        return {
          data: {
            user: options.senderId === null ? null : { id: options.senderId ?? SENDER_ID },
          },
        };
      },
    },
    from(table: string) {
      if (table === "practice_profiles") {
        const currentFilters = new Map<string, unknown>();
        const builder = {
          select() {
            return builder;
          },
          eq(column: string, value: unknown) {
            profileFilters.push({ column, value });
            currentFilters.set(column, value);
            return builder;
          },
          async maybeSingle() {
            if (options.recipientSelectError) {
              return { data: null, error: options.recipientSelectError };
            }
            const match = (options.recipientProfiles ?? []).find((profile) => {
              if (!profile.isAdultDeclared) return false;
              for (const [col, val] of currentFilters.entries()) {
                if (col === "user_id" && profile.user_id !== val) return false;
                if (col === "active" && profile.active !== val) return false;
                if (col === "status" && profile.status !== val) return false;
              }
              return true;
            });
            return {
              data: match ? { user_id: match.user_id } : null,
              error: null,
            };
          },
        };
        return builder;
      }

      if (table === "practice_requests") {
        return {
          insert(payload: Record<string, unknown>) {
            inserts.push(payload);
            return {
              select() {
                return {
                  async single() {
                    if (options.insertError) {
                      return { data: null, error: options.insertError };
                    }
                    return {
                      data: {
                        id: "33333333-3333-4333-8333-333333333333",
                        to_user_id: payload.to_user_id,
                        status: payload.status,
                        created_at: "2026-12-30T12:00:00.000Z",
                      },
                      error: null,
                    };
                  },
                };
              },
            };
          },
        };
      }

      throw new Error(`Unexpected table: ${table}`);
    },
  };

  return {
    supabase: supabase as unknown as SupabaseClient,
    profileFilters,
    inserts,
  };
}

function makePostRequest(body: Record<string, unknown>) {
  return new Request("http://localhost/api/community/practice/requests", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost",
      "sec-fetch-site": "same-origin",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/community/practice/requests", () => {
  beforeEach(() => {
    createClientMock.mockReset();
    isCommunityFlagEnabledMock.mockReset();
    isCommunityFlagEnabledMock.mockResolvedValue(true);
  });

  it("returns 201 and inserts when the recipient is an active, visible, adult-declared profile", async () => {
    const mock = createRequestsSupabaseMock({
      recipientProfiles: [
        {
          user_id: RECIPIENT_ID,
          active: true,
          status: "visible",
          isAdultDeclared: true,
        },
      ],
    });
    createClientMock.mockResolvedValue(mock.supabase);

    const res = await POST(
      makePostRequest({
        toUserId: RECIPIENT_ID,
        message: "¿Practicamos un caso de consultoría esta semana?",
      }),
    );

    expect(res.status).toBe(201);
    expect(mock.profileFilters).toEqual([
      { column: "user_id", value: RECIPIENT_ID },
      { column: "active", value: true },
      { column: "status", value: "visible" },
    ]);
    expect(mock.inserts).toEqual([
      {
        from_user_id: SENDER_ID,
        to_user_id: RECIPIENT_ID,
        message: "¿Practicamos un caso de consultoría esta semana?",
        status: "pending",
      },
    ]);
  });

  it.each([
    {
      label: "inactive recipient (active = false)",
      recipientProfiles: [
        {
          user_id: RECIPIENT_ID,
          active: false,
          status: "visible" as const,
          isAdultDeclared: true,
        },
      ],
    },
    {
      label: "hidden recipient (status = hidden)",
      recipientProfiles: [
        {
          user_id: RECIPIENT_ID,
          active: true,
          status: "hidden" as const,
          isAdultDeclared: true,
        },
      ],
    },
    {
      label: "removed recipient (status = removed)",
      recipientProfiles: [
        {
          user_id: RECIPIENT_ID,
          active: true,
          status: "removed" as const,
          isAdultDeclared: true,
        },
      ],
    },
    {
      label: "non-opted-in recipient (no practice_profiles row)",
      recipientProfiles: [],
    },
    {
      label: "underage or undeclared recipient",
      recipientProfiles: [
        {
          user_id: RECIPIENT_ID,
          active: true,
          status: "visible" as const,
          isAdultDeclared: false,
        },
      ],
    },
  ])("returns uniform 404 without inserting for $label", async ({ recipientProfiles }) => {
    const mock = createRequestsSupabaseMock({ recipientProfiles });
    createClientMock.mockResolvedValue(mock.supabase);

    const res = await POST(
      makePostRequest({
        toUserId: RECIPIENT_ID,
        message: "¿Practicamos un caso de consultoría esta semana?",
      }),
    );

    expect(res.status).toBe(404);
    const json = (await res.json()) as { ok: boolean; error: string };
    expect(json.ok).toBe(false);
    expect(json.error).toBe("Este perfil de práctica no está disponible para recibir solicitudes.");
    expect(mock.inserts).toHaveLength(0);
  });

  it("returns 500 without inserting when the recipient lookup fails", async () => {
    const mock = createRequestsSupabaseMock({
      recipientSelectError: { code: "XX000", message: "db error" },
    });
    createClientMock.mockResolvedValue(mock.supabase);

    const res = await POST(
      makePostRequest({
        toUserId: RECIPIENT_ID,
        message: "¿Practicamos un caso de consultoría esta semana?",
      }),
    );

    expect(res.status).toBe(500);
    expect(mock.inserts).toHaveLength(0);
  });

  it("returns 403 with a combined sender/recipient message when RLS rejects the insert with 42501", async () => {
    const mock = createRequestsSupabaseMock({
      recipientProfiles: [
        {
          user_id: RECIPIENT_ID,
          active: true,
          status: "visible",
          isAdultDeclared: true,
        },
      ],
      insertError: {
        code: "42501",
        message: 'new row violates row-level security policy for table "practice_requests"',
      },
    });
    createClientMock.mockResolvedValue(mock.supabase);

    const res = await POST(
      makePostRequest({
        toUserId: RECIPIENT_ID,
        message: "¿Practicamos un caso de consultoría esta semana?",
      }),
    );

    expect(res.status).toBe(403);
    const json = (await res.json()) as { ok: boolean; error: string };
    expect(json.ok).toBe(false);
    expect(json.error).toContain("18+");
    expect(json.error).toContain("destinatario");
  });

  it("returns 400 without querying practice_profiles or inserting on self-requests", async () => {
    const mock = createRequestsSupabaseMock({});
    createClientMock.mockResolvedValue(mock.supabase);

    const res = await POST(
      makePostRequest({
        toUserId: SENDER_ID,
        message: "¿Practicamos un caso de consultoría esta semana?",
      }),
    );

    expect(res.status).toBe(400);
    expect(mock.profileFilters).toHaveLength(0);
    expect(mock.inserts).toHaveLength(0);
  });
});
