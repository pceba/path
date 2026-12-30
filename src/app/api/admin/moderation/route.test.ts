import { beforeEach, describe, expect, it, vi } from "vitest";

const { getAdminSessionMock } = vi.hoisted(() => ({
  getAdminSessionMock: vi.fn(),
}));

vi.mock("@/lib/admin/session", () => ({
  getAdminSession: getAdminSessionMock,
}));

import { POST } from "./route";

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
    expect(supabaseSpy.from).toHaveBeenNthCalledWith(1, "moderation_actions");
    expect(supabaseSpy.from).toHaveBeenNthCalledWith(2, "community_questions");
    expect(supabaseSpy.from).toHaveBeenNthCalledWith(3, "community_reports");
  });
});
