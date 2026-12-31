import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClientMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

import { GET } from "./route";

function makeRequest(path: string) {
  return new NextRequest(`https://path.example${path}`);
}

describe("GET /auth/callback", () => {
  beforeEach(() => {
    createClientMock.mockReset();
  });

  it("redirects to error=config when Supabase client is not configured", async () => {
    createClientMock.mockResolvedValue(null);

    const res = await GET(makeRequest("/auth/callback?code=abc"));
    expect(res.headers.get("location")).toBe("https://path.example/entrar?error=config");
  });

  it("preserves a safe next path on error=config redirects", async () => {
    createClientMock.mockResolvedValue(null);

    const res = await GET(makeRequest("/auth/callback?code=abc&next=%2Fcuenta%2Falertas"));
    expect(res.headers.get("location")).toBe(
      "https://path.example/entrar?error=config&next=%2Fcuenta%2Falertas",
    );
  });

  it("redirects to error=enlace when code is missing", async () => {
    createClientMock.mockResolvedValue({
      auth: { exchangeCodeForSession: vi.fn() },
    });

    const res = await GET(makeRequest("/auth/callback"));
    expect(res.headers.get("location")).toBe("https://path.example/entrar?error=enlace");
  });

  it("preserves a safe next path when code is missing", async () => {
    createClientMock.mockResolvedValue({
      auth: { exchangeCodeForSession: vi.fn() },
    });

    const res = await GET(makeRequest("/auth/callback?next=%2Fcuenta%2Fguardados"));
    expect(res.headers.get("location")).toBe(
      "https://path.example/entrar?error=enlace&next=%2Fcuenta%2Fguardados",
    );
  });

  it("redirects to error=enlace and preserves next when exchangeCodeForSession fails", async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue({
      error: { message: "otp_expired" },
    });
    createClientMock.mockResolvedValue({
      auth: { exchangeCodeForSession },
    });

    const res = await GET(makeRequest("/auth/callback?code=expired&next=%2Fcuenta%2Fpractica"));
    expect(exchangeCodeForSession).toHaveBeenCalledWith("expired");
    expect(res.headers.get("location")).toBe(
      "https://path.example/entrar?error=enlace&next=%2Fcuenta%2Fpractica",
    );
  });

  it("sanitizes unsafe next values to /cuenta on both error and success redirects", async () => {
    const exchangeCodeForSession = vi
      .fn()
      .mockResolvedValueOnce({ error: { message: "invalid" } })
      .mockResolvedValueOnce({ error: null });
    createClientMock.mockResolvedValue({
      auth: { exchangeCodeForSession },
    });

    const errRes = await GET(
      makeRequest("/auth/callback?code=bad&next=https%3A%2F%2Fevil.example%2Fphish"),
    );
    expect(errRes.headers.get("location")).toBe("https://path.example/entrar?error=enlace");

    const okRes = await GET(makeRequest("/auth/callback?code=good&next=%2F%2Fevil.example"));
    expect(okRes.headers.get("location")).toBe("https://path.example/cuenta");
  });

  it("redirects to the validated next target after exchanging a valid code", async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({
      auth: { exchangeCodeForSession },
    });

    const res = await GET(makeRequest("/auth/callback?code=good&next=%2Fcuenta%2Falertas"));
    expect(exchangeCodeForSession).toHaveBeenCalledWith("good");
    expect(res.headers.get("location")).toBe("https://path.example/cuenta/alertas");
  });
});
