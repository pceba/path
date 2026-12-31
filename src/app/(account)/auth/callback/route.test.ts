import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClientMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

import { GET } from "./route";

describe("GET /auth/callback", () => {
  beforeEach(() => {
    createClientMock.mockReset();
  });

  it("redirects back to /admin after exchanging the magic-link code", async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({ auth: { exchangeCodeForSession } });

    const req = new NextRequest("https://path.example/auth/callback?code=abc123&next=%2Fadmin");
    const res = await GET(req);

    expect(exchangeCodeForSession).toHaveBeenCalledWith("abc123");
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://path.example/admin");
  });

  it("falls back to /cuenta when next is an external or disallowed path", async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({ auth: { exchangeCodeForSession } });

    const req = new NextRequest(
      "https://path.example/auth/callback?code=abc123&next=https%3A%2F%2Fevil.example%2Fadmin",
    );
    const res = await GET(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://path.example/cuenta");
  });

  it("redirects to /entrar?error=servicio when code exchange fails", async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue({ error: { message: "bad code" } });
    createClientMock.mockResolvedValue({ auth: { exchangeCodeForSession } });

    const req = new NextRequest("https://path.example/auth/callback?code=bad&next=%2Fadmin");
    const res = await GET(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://path.example/entrar?error=servicio");
  });
});
