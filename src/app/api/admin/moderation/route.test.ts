import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const { getAdminSessionMock } = vi.hoisted(() => ({
  getAdminSessionMock: vi.fn(),
}));

vi.mock("@/lib/admin/session", () => ({
  getAdminSession: getAdminSessionMock,
}));

import { POST } from "./route";

interface RecordedOperation {
  table: string;
  op: "insert" | "update";
  payload: Record<string, unknown>;
  matchColumn?: string;
  matchValue?: string;
}

interface MockSupabaseOptions {
  updateErrors?: Record<string, { message: string } | null>;
  insertError?: { message: string } | null;
}

function createMockSupabase(options: MockSupabaseOptions = {}) {
  const operations: RecordedOperation[] = [];
  const updateErrors = options.updateErrors ?? {};

  const supabase = {
    from(table: string) {
      return {
        insert(payload: Record<string, unknown>) {
          operations.push({ table, op: "insert", payload });
          return {
            select() {
              return {
                async single() {
                  if (options.insertError) {
                    return { data: null, error: options.insertError };
                  }
                  return {
                    data: {
                      id: 1,
                      ...payload,
                      created_at: "2026-12-30T12:00:00.000Z",
                    },
                    error: null,
                  };
                },
              };
            },
          };
        },
        update(payload: Record<string, unknown>) {
          return {
            async eq(matchColumn: string, matchValue: string) {
              operations.push({ table, op: "update", payload, matchColumn, matchValue });
              return { error: updateErrors[table] ?? null };
            },
          };
        },
      };
    },
  };

  return { supabase: supabase as unknown as SupabaseClient, operations };
}

function makeRequest(body: Record<string, unknown>) {
  return new Request("http://localhost/api/admin/moderation", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost",
      "sec-fetch-site": "same-origin",
    },
    body: JSON.stringify(body),
  });
}

const REPORT_ID = "00000000-0000-4000-8000-000000000030";
const TARGET_ID = "00000000-0000-4000-8000-000000000031";
const MODERATOR_ID = "00000000-0000-4000-8000-000000000099";

describe("POST /api/admin/moderation", () => {
  beforeEach(() => {
    getAdminSessionMock.mockReset();
  });

  it("hides and restores interview debriefs before resolving the report", async () => {
    for (const [action, expectedStatus] of [
      ["hide", "hidden"],
      ["remove", "hidden"],
      ["restore", "visible"],
    ] as const) {
      const { supabase, operations } = createMockSupabase();
      getAdminSessionMock.mockResolvedValue({
        ok: true,
        userId: MODERATOR_ID,
        email: "mod@example.test",
        role: "moderator",
        supabase,
      });

      const res = await POST(
        makeRequest({
          reportId: REPORT_ID,
          targetType: "debrief",
          targetId: TARGET_ID,
          action,
          reasonCode: "misinformation",
          statementOfReasons: "Debrief moderated for violating community verification standards.",
        }),
      );

      expect(res.status).toBe(201);
      const json = (await res.json()) as { ok: boolean; reportStatus: string };
      expect(json.ok).toBe(true);
      expect(json.reportStatus).toBe("resolved");

      expect(operations.map((o) => `${o.op}:${o.table}`)).toEqual([
        "update:interview_debriefs",
        "insert:moderation_actions",
        "update:community_reports",
      ]);
      expect(operations[0]).toMatchObject({
        table: "interview_debriefs",
        op: "update",
        payload: { status: expectedStatus },
        matchColumn: "id",
        matchValue: TARGET_ID,
      });
      expect(operations[2]).toMatchObject({
        table: "community_reports",
        op: "update",
        payload: { status: "resolved" },
        matchColumn: "id",
        matchValue: REPORT_ID,
      });
    }
  });

  it("hides, removes, and restores practice profiles via status by user_id before resolving the report", async () => {
    for (const [action, expectedStatus] of [
      ["hide", "hidden"],
      ["remove", "removed"],
      ["restore", "visible"],
    ] as const) {
      const { supabase, operations } = createMockSupabase();
      getAdminSessionMock.mockResolvedValue({
        ok: true,
        userId: MODERATOR_ID,
        email: "mod@example.test",
        role: "moderator",
        supabase,
      });

      const res = await POST(
        makeRequest({
          reportId: REPORT_ID,
          targetType: "practice_profile",
          targetId: TARGET_ID,
          action,
          reasonCode: "harassment",
          statementOfReasons: "Practice profile moderated after verified community report.",
        }),
      );

      expect(res.status).toBe(201);
      expect(operations.map((o) => `${o.op}:${o.table}`)).toEqual([
        "update:practice_profiles",
        "insert:moderation_actions",
        "update:community_reports",
      ]);
      expect(operations[0]).toMatchObject({
        table: "practice_profiles",
        op: "update",
        matchColumn: "user_id",
        matchValue: TARGET_ID,
      });
      expect(operations[0]?.payload.status).toBe(expectedStatus);
      expect(operations[0]?.payload.active).toBeUndefined();
      expect(typeof operations[0]?.payload.updated_at).toBe("string");
    }
  });

  it("updates question and answer targets and supports dismiss without content updates", async () => {
    const qMock = createMockSupabase();
    getAdminSessionMock.mockResolvedValue({
      ok: true,
      userId: MODERATOR_ID,
      email: "mod@example.test",
      role: "moderator",
      supabase: qMock.supabase,
    });
    const qRes = await POST(
      makeRequest({
        reportId: REPORT_ID,
        targetType: "question",
        targetId: TARGET_ID,
        action: "remove",
        reasonCode: "spam",
        statementOfReasons: "Question removed for spam policy violation.",
      }),
    );
    expect(qRes.status).toBe(201);
    expect(qMock.operations[0]).toMatchObject({
      table: "community_questions",
      op: "update",
      matchColumn: "id",
      matchValue: TARGET_ID,
    });
    expect(qMock.operations[0]?.payload.status).toBe("removed");

    const dMock = createMockSupabase();
    getAdminSessionMock.mockResolvedValue({
      ok: true,
      userId: MODERATOR_ID,
      email: "mod@example.test",
      role: "moderator",
      supabase: dMock.supabase,
    });
    const dRes = await POST(
      makeRequest({
        reportId: REPORT_ID,
        targetType: "answer",
        targetId: TARGET_ID,
        action: "dismiss",
        reasonCode: "other",
        statementOfReasons: "Report dismissed after manual review of the answer.",
      }),
    );
    expect(dRes.status).toBe(201);
    expect(dMock.operations.map((o) => `${o.op}:${o.table}`)).toEqual([
      "insert:moderation_actions",
      "update:community_reports",
    ]);
    expect(dMock.operations[1]?.payload).toEqual({ status: "dismissed" });
  });

  it("returns 500 and does not close community_reports when content update fails", async () => {
    const { supabase, operations } = createMockSupabase({
      updateErrors: {
        community_questions: { message: "permission denied" },
      },
    });
    getAdminSessionMock.mockResolvedValue({
      ok: true,
      userId: MODERATOR_ID,
      email: "mod@example.test",
      role: "moderator",
      supabase,
    });

    const res = await POST(
      makeRequest({
        reportId: REPORT_ID,
        targetType: "question",
        targetId: TARGET_ID,
        action: "hide",
        reasonCode: "spam",
        statementOfReasons: "Audit verification statement of reasons for question",
      }),
    );

    expect(res.status).toBe(500);
    const json = (await res.json()) as { ok: boolean; error: string };
    expect(json.ok).toBe(false);
    expect(operations.map((o) => `${o.op}:${o.table}`)).toEqual(["update:community_questions"]);
  });

  it("returns 400 for unsupported target and action combinations without writing to the database", async () => {
    for (const [targetType, action] of [
      ["question", "restrict_user"],
      ["user", "hide"],
      ["user", "restrict_user"],
    ] as const) {
      const { supabase, operations } = createMockSupabase();
      getAdminSessionMock.mockResolvedValue({
        ok: true,
        userId: MODERATOR_ID,
        email: "mod@example.test",
        role: "moderator",
        supabase,
      });

      const res = await POST(
        makeRequest({
          reportId: REPORT_ID,
          targetType,
          targetId: TARGET_ID,
          action,
          reasonCode: "spam",
          statementOfReasons: "Statement of reasons for unsupported moderation combination.",
        }),
      );

      expect(res.status).toBe(400);
      expect(operations).toHaveLength(0);
    }
  });
});

const VALID_BODY = JSON.stringify({
  reportId: "33333333-3333-4333-8333-333333333333",
  targetType: "question",
  targetId: "44444444-4444-4444-8444-444444444444",
  action: "hide",
  reasonCode: "spam",
  statementOfReasons: "Valid moderation reason with sufficient detail for DSA Art. 17.",
});

function createSupabaseSpy() {
  const from = vi.fn((table: string) => {
    if (table === "moderation_actions") {
      return {
        insert: vi.fn(() => ({
          select: vi.fn(() => ({
            single: vi.fn().mockResolvedValue({
              data: { id: "action-1", action: "hide" },
              error: null,
            }),
          })),
        })),
      };
    }
    return {
      update: vi.fn(() => ({
        eq: vi.fn().mockResolvedValue({ error: null }),
      })),
    };
  });
  return { from };
}

describe("POST /api/admin/moderation CSRF and Content-Type guards", () => {
  let supabaseSpy: ReturnType<typeof createSupabaseSpy>;

  beforeEach(() => {
    supabaseSpy = createSupabaseSpy();
    getAdminSessionMock.mockResolvedValue({
      ok: true,
      userId: "admin-user-1",
      role: "moderator",
      supabase: supabaseSpy,
    });
  });

  it("blocks cross-origin text/plain requests with 403 and performs zero database writes", async () => {
    const req = new Request("http://127.0.0.1:3000/api/admin/moderation", {
      method: "POST",
      headers: {
        "content-type": "text/plain",
        origin: "https://untrusted.example",
        "sec-fetch-site": "cross-site",
      },
      body: VALID_BODY,
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(supabaseSpy.from).not.toHaveBeenCalled();
  });

  it("blocks sibling-subdomain Origin and Sec-Fetch-Site: same-site with 403 and zero writes", async () => {
    const subdomainReq = new Request("https://pathcareers.app/api/admin/moderation", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://sub.pathcareers.app",
      },
      body: VALID_BODY,
    });
    const subdomainRes = await POST(subdomainReq);
    expect(subdomainRes.status).toBe(403);
    expect(supabaseSpy.from).not.toHaveBeenCalled();

    const sameSiteReq = new Request("http://127.0.0.1:3000/api/admin/moderation", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://127.0.0.1:3000",
        "sec-fetch-site": "same-site",
      },
      body: VALID_BODY,
    });
    const sameSiteRes = await POST(sameSiteReq);
    expect(sameSiteRes.status).toBe(403);
    expect(supabaseSpy.from).not.toHaveBeenCalled();
  });

  it("blocks same-origin text/plain requests with 415 and performs zero database writes", async () => {
    const req = new Request("http://127.0.0.1:3000/api/admin/moderation", {
      method: "POST",
      headers: {
        "content-type": "text/plain",
        origin: "http://127.0.0.1:3000",
        "sec-fetch-site": "same-origin",
      },
      body: VALID_BODY,
    });

    const res = await POST(req);
    expect(res.status).toBe(415);
    expect(supabaseSpy.from).not.toHaveBeenCalled();
  });

  it("allows legitimate same-origin application/json requests and executes all 3 writes", async () => {
    const req = new Request("http://127.0.0.1:3000/api/admin/moderation", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://127.0.0.1:3000",
        "sec-fetch-site": "same-origin",
      },
      body: VALID_BODY,
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    expect(supabaseSpy.from).toHaveBeenCalledTimes(3);
    expect(supabaseSpy.from).toHaveBeenNthCalledWith(1, "community_questions");
    expect(supabaseSpy.from).toHaveBeenNthCalledWith(2, "moderation_actions");
    expect(supabaseSpy.from).toHaveBeenNthCalledWith(3, "community_reports");
  });
});
