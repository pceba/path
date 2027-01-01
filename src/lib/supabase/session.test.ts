import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getSupabaseEnvMock = vi.fn();
const getUserMock = vi.fn();

vi.mock("./env", () => ({
  getSupabaseEnv: () => getSupabaseEnvMock(),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: {
      getUser: () => getUserMock(),
    },
  }),
}));

import { updateSession } from "./session";

describe("updateSession", () => {
  beforeEach(() => {
    getSupabaseEnvMock.mockReset();
    getUserMock.mockReset();
  });

  it("preserves query parameters in next when redirecting anonymous /cuenta/* requests", async () => {
    getSupabaseEnvMock.mockReturnValue(null);
    const req = new NextRequest(
      "https://path.local/cuenta/alertas?origen=calendario&industria=consultoria",
    );

    const res = await updateSession(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "https://path.local/entrar?next=%2Fcuenta%2Falertas%3Forigen%3Dcalendario%26industria%3Dconsultoria",
    );
  });

  it("redirects anonymous /cuenta/alertas without query parameters to /entrar?next=%2Fcuenta%2Falertas", async () => {
    getSupabaseEnvMock.mockReturnValue(null);
    const req = new NextRequest("https://path.local/cuenta/alertas");

    const res = await updateSession(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("https://path.local/entrar?next=%2Fcuenta%2Falertas");
  });

  it("preserves query parameters in next when redirecting anonymous /admin/* requests", async () => {
    getSupabaseEnvMock.mockReturnValue(null);
    const req = new NextRequest("https://path.local/admin/moderacion?estado=abierto");

    const res = await updateSession(req);

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "https://path.local/entrar?next=%2Fadmin%2Fmoderacion%3Festado%3Dabierto",
    );
  });

  it("allows authenticated /cuenta/* requests through without redirecting", async () => {
    getSupabaseEnvMock.mockReturnValue({ url: "https://sb.local", anonKey: "anon" });
    getUserMock.mockResolvedValue({ data: { user: { id: "u1" } } });
    const req = new NextRequest("https://path.local/cuenta/alertas?origen=calendario");

    const res = await updateSession(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });

  it("allows public routes through without redirecting", async () => {
    getSupabaseEnvMock.mockReturnValue(null);
    const req = new NextRequest("https://path.local/alertas?origen=calendario");

    const res = await updateSession(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
  });
});
