import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

class RedirectError extends Error {
  constructor(public readonly url: string) {
    super(`NEXT_REDIRECT:${url}`);
  }
}

const { redirectMock, headersMock, createClientMock } = vi.hoisted(() => ({
  redirectMock: vi.fn((url: string): never => {
    throw new RedirectError(url);
  }),
  headersMock: vi.fn(),
  createClientMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirectMock(url),
}));

vi.mock("next/headers", () => ({
  headers: () => headersMock(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: () => createClientMock(),
}));

import { requestMagicLink } from "./actions";
import EntrarPage from "./page";

function makeFormData(fields: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) {
    fd.set(k, v);
  }
  return fd;
}

async function expectRedirect(formData: FormData): Promise<string> {
  try {
    await requestMagicLink(formData);
  } catch (err) {
    if (err instanceof RedirectError) return err.url;
    throw err;
  }
  throw new Error("Expected requestMagicLink to redirect");
}

describe("requestMagicLink", () => {
  beforeEach(() => {
    redirectMock.mockClear();
    headersMock.mockReset();
    createClientMock.mockReset();
    headersMock.mockResolvedValue(new Headers({ origin: "https://path.example" }));
  });

  it("preserves next on enviado=1 redirect and omits email from the URL", async () => {
    const signInWithOtp = vi.fn().mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({ auth: { signInWithOtp } });

    const url = await expectRedirect(
      makeFormData({
        mode: "entrar",
        email: "lucia@example.test",
        next: "/cuenta/alertas",
      }),
    );

    expect(url).toBe("/entrar?enviado=1&next=%2Fcuenta%2Falertas");
    expect(url).not.toContain("lucia");
    expect(signInWithOtp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "lucia@example.test",
        options: expect.objectContaining({
          shouldCreateUser: false,
          emailRedirectTo: expect.stringContaining("/auth/callback?next=%2Fcuenta%2Falertas"),
        }),
      }),
    );
  });

  it("preserves modo=crear and next on account-creation confirmation redirect", async () => {
    const signInWithOtp = vi.fn().mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({ auth: { signInWithOtp } });

    const url = await expectRedirect(
      makeFormData({
        mode: "crear",
        email: "lucia@example.test",
        birth_year: "2004",
        age_ok: "on",
        next: "/cuenta/guardados",
      }),
    );

    expect(url).toBe("/entrar?modo=crear&enviado=1&next=%2Fcuenta%2Fguardados");
  });

  it("sanitizes unsafe next values to /cuenta and omits next from enviado=1 redirect", async () => {
    const signInWithOtp = vi.fn().mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({ auth: { signInWithOtp } });

    const url = await expectRedirect(
      makeFormData({
        mode: "entrar",
        email: "lucia@example.test",
        next: "https://evil.example/steal",
      }),
    );

    expect(url).toBe("/entrar?enviado=1");
  });

  it("keeps privacy behavior for non-429 and non-5xx errors while preserving next", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const signInWithOtp = vi.fn().mockResolvedValue({
      error: { status: 422, code: "otp_disabled" },
    });
    createClientMock.mockResolvedValue({ auth: { signInWithOtp } });

    const url = await expectRedirect(
      makeFormData({
        mode: "entrar",
        email: "missing@example.test",
        next: "/cuenta/practica",
      }),
    );

    expect(url).toBe("/entrar?enviado=1&next=%2Fcuenta%2Fpractica");
    expect(errorSpy).toHaveBeenCalledWith("magic link failed", {
      status: 422,
      code: "otp_disabled",
    });
    errorSpy.mockRestore();
  });

  it("redirects 429 to error=limite, 5xx to error=servicio, and null client to error=config", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    createClientMock.mockResolvedValueOnce(null);
    const configUrl = await expectRedirect(
      makeFormData({ mode: "entrar", email: "lucia@example.test", next: "/cuenta/alertas" }),
    );
    expect(configUrl).toBe("/entrar?error=config&next=%2Fcuenta%2Falertas");

    createClientMock.mockResolvedValueOnce({
      auth: { signInWithOtp: vi.fn().mockResolvedValue({ error: { status: 429, code: "rate" } }) },
    });
    const limitUrl = await expectRedirect(
      makeFormData({ mode: "entrar", email: "lucia@example.test", next: "/cuenta/alertas" }),
    );
    expect(limitUrl).toBe("/entrar?error=limite&next=%2Fcuenta%2Falertas");

    createClientMock.mockResolvedValueOnce({
      auth: { signInWithOtp: vi.fn().mockResolvedValue({ error: { status: 503, code: "down" } }) },
    });
    const serviceUrl = await expectRedirect(
      makeFormData({ mode: "entrar", email: "lucia@example.test", next: "/cuenta/alertas" }),
    );
    expect(serviceUrl).toBe("/entrar?error=servicio&next=%2Fcuenta%2Falertas");

    errorSpy.mockRestore();
  });
});

describe("EntrarPage", () => {
  it("renders the expired-link error notice for ?error=enlace", async () => {
    const html = renderToStaticMarkup(
      await EntrarPage({ searchParams: Promise.resolve({ error: "enlace" }) }),
    );

    expect(html).toContain("ha caducado");
    expect(html).toContain("otro navegador");
    expect(html).toContain("Pide uno nuevo");
  });

  it("renders sent-state recovery button and crea una link preserving next in entrar mode", async () => {
    const html = renderToStaticMarkup(
      await EntrarPage({
        searchParams: Promise.resolve({
          enviado: "1",
          error: "enlace",
          next: "/cuenta/alertas",
        }),
      }),
    );

    expect(html).toContain("Probar con otro correo o pedir otro enlace");
    expect(html).toContain('href="/entrar?next=%2Fcuenta%2Falertas"');
    expect(html).toContain('href="/entrar?modo=crear&amp;next=%2Fcuenta%2Falertas"');
    expect(html).not.toContain("enviado=1");
    expect(html).not.toContain("error=enlace");
  });

  it("preserves modo=crear and next on the sent-state recovery button in crear mode", async () => {
    const html = renderToStaticMarkup(
      await EntrarPage({
        searchParams: Promise.resolve({
          modo: "crear",
          enviado: "1",
          next: "/cuenta/guardados",
        }),
      }),
    );

    expect(html).toContain("Probar con otro correo o pedir otro enlace");
    expect(html).toContain('href="/entrar?modo=crear&amp;next=%2Fcuenta%2Fguardados"');
    expect(html).not.toContain("crea una");
  });

  it("sanitizes unsafe next values on sent-state recovery and crea una links", async () => {
    const html = renderToStaticMarkup(
      await EntrarPage({
        searchParams: Promise.resolve({
          enviado: "1",
          next: "https://evil.example/redirect",
        }),
      }),
    );

    expect(html).toContain('href="/entrar"');
    expect(html).toContain('href="/entrar?modo=crear"');
    expect(html).not.toContain("evil.example");
  });
});
