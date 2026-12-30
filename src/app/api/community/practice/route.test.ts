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

import { GET, PUT } from "./route";

const USER_ID = "00000000-0000-4000-8000-000000000041";

function createPracticeSupabaseMock(options: {
  userId?: string | null;
  selectRows?: Record<string, unknown>[];
  selectError?: { code?: string; message: string } | null;
  upsertError?: { code?: string; message: string } | null;
}) {
  const filters: Array<{ column: string; value: unknown }> = [];
  const upserts: Array<{ payload: Record<string, unknown>; opts: unknown }> = [];

  const queryBuilder = {
    select() {
      return queryBuilder;
    },
    eq(column: string, value: unknown) {
      filters.push({ column, value });
      return queryBuilder;
    },
    order() {
      return queryBuilder;
    },
    limit() {
      return queryBuilder;
    },
    then<TResult1 = unknown, TResult2 = never>(
      onfulfilled?:
        | ((value: {
            data: Record<string, unknown>[];
            error: { code?: string; message: string } | null;
          }) => TResult1 | PromiseLike<TResult1>)
        | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
    ) {
      return Promise.resolve({
        data: options.selectRows ?? [],
        error: options.selectError ?? null,
      }).then(onfulfilled, onrejected);
    },
  };

  const supabase = {
    auth: {
      async getUser() {
        return {
          data: {
            user: options.userId === null ? null : { id: options.userId ?? USER_ID },
          },
        };
      },
    },
    from(table: string) {
      expect(table).toBe("practice_profiles");
      return {
        select() {
          return queryBuilder;
        },
        upsert(payload: Record<string, unknown>, opts: unknown) {
          upserts.push({ payload, opts });
          return {
            select() {
              return {
                async single() {
                  if (options.upsertError) {
                    return { data: null, error: options.upsertError };
                  }
                  return { data: payload, error: null };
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
    filters,
    upserts,
  };
}

function makePutRequest(body: Record<string, unknown>) {
  return new Request("http://localhost/api/community/practice", {
    method: "PUT",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost",
      "sec-fetch-site": "same-origin",
    },
    body: JSON.stringify(body),
  });
}

describe("/api/community/practice", () => {
  beforeEach(() => {
    createClientMock.mockReset();
    isCommunityFlagEnabledMock.mockReset();
    isCommunityFlagEnabledMock.mockResolvedValue(true);
  });

  it("GET filters practice profiles by both active = true and status = visible", async () => {
    const mock = createPracticeSupabaseMock({
      selectRows: [
        {
          user_id: USER_ID,
          industry_slug: "consultoria",
          practice_kind: "caso",
          availability_slots: ["lunes-tarde"],
          bio: "Preparando casos.",
          updated_at: "2026-12-30T12:00:00.000Z",
        },
      ],
    });
    createClientMock.mockResolvedValue(mock.supabase);

    const res = await GET(
      new Request("http://localhost/api/community/practice?industry=consultoria"),
    );
    expect(res.status).toBe(200);
    expect(mock.filters).toEqual([
      { column: "active", value: true },
      { column: "status", value: "visible" },
      { column: "industry_slug", value: "consultoria" },
    ]);
  });

  it("PUT upserts only user-controlled fields and never passes moderation status", async () => {
    const mock = createPracticeSupabaseMock({});
    createClientMock.mockResolvedValue(mock.supabase);

    const res = await PUT(
      makePutRequest({
        industrySlug: "consultoria",
        practiceKind: "caso",
        availabilitySlots: ["lunes-tarde"],
        bio: "Disponible esta semana.",
        active: true,
        status: "visible",
      }),
    );

    expect(res.status).toBe(200);
    expect(mock.upserts).toHaveLength(1);
    expect(mock.upserts[0]?.payload).toMatchObject({
      user_id: USER_ID,
      industry_slug: "consultoria",
      practice_kind: "caso",
      availability_slots: ["lunes-tarde"],
      bio: "Disponible esta semana.",
      active: true,
    });
    expect("status" in (mock.upserts[0]?.payload ?? {})).toBe(false);
  });

  it("PUT returns 403 when PostgreSQL RLS rejects a moderated profile with 42501", async () => {
    const mock = createPracticeSupabaseMock({
      upsertError: {
        code: "42501",
        message:
          'new row violates row-level security policy (USING expression) for table "practice_profiles"',
      },
    });
    createClientMock.mockResolvedValue(mock.supabase);

    const res = await PUT(
      makePutRequest({
        industrySlug: "consultoria",
        practiceKind: "caso",
        availabilitySlots: ["lunes-tarde"],
        bio: "restored-marker",
        active: true,
      }),
    );

    expect(res.status).toBe(403);
    const json = (await res.json()) as { ok: boolean; error: string };
    expect(json.ok).toBe(false);
    expect(json.error).toContain("moderación");
  });
});
