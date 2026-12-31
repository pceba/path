import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { createClientMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

import { GET } from "./route";

function makeCallbackRequest(query = "") {
  return new NextRequest(`https://path.example/auth/callback${query}`);
}

describe("GET /auth/callback", () => {
  beforeEach(() => {
    createClientMock.mockReset();
  });

  it("redirects to /admin when the code exchange succeeds", async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({ auth: { exchangeCodeForSession } });

    const res = await GET(makeCallbackRequest("?code=valid-code&next=/admin"));

    expect(exchangeCodeForSession).toHaveBeenCalledWith("valid-code");
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://path.example/admin");
  });

  it("falls back to /cuenta on open-redirect next values after valid exchange", async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({ auth: { exchangeCodeForSession } });

    const res = await GET(makeCallbackRequest("?code=valid-code&next=//evil.com"));

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://path.example/cuenta");
  });

  it("redirects to /entrar?error=enlace preserving next when code is missing", async () => {
    const exchangeCodeForSession = vi.fn();
    createClientMock.mockResolvedValue({ auth: { exchangeCodeForSession } });

    const res = await GET(makeCallbackRequest("?next=/admin"));

    expect(exchangeCodeForSession).not.toHaveBeenCalled();
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "https://path.example/entrar?error=enlace&next=%2Fadmin",
    );
  });

  it("redirects to /entrar?error=enlace preserving next when code exchange fails", async () => {
    const exchangeCodeForSession = vi.fn().mockResolvedValue({
      error: { message: "Token has expired or is invalid" },
    });
    createClientMock.mockResolvedValue({ auth: { exchangeCodeForSession } });

    const res = await GET(makeCallbackRequest("?code=expired&next=/admin"));

    expect(exchangeCodeForSession).toHaveBeenCalledWith("expired");
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "https://path.example/entrar?error=enlace&next=%2Fadmin",
    );
  });

  it("redirects to /entrar?error=config when Supabase is unconfigured", async () => {
    createClientMock.mockResolvedValue(null);

    const res = await GET(makeCallbackRequest());

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://path.example/entrar?error=config");
  });

  it("preserves next on error=config when Supabase is unconfigured", async () => {
    createClientMock.mockResolvedValue(null);

    const res = await GET(makeCallbackRequest("?next=/admin"));

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "https://path.example/entrar?error=config&next=%2Fadmin",
    );
  });
});
