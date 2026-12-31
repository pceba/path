import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClientMock, headersMock, redirectMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  headersMock: vi.fn(),
  redirectMock: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("next/headers", () => ({
  headers: headersMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

import { requestMagicLink } from "./actions";

function makeFormData(entries: Record<string, string>) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    fd.set(key, value);
  }
  return fd;
}

describe("requestMagicLink", () => {
  beforeEach(() => {
    createClientMock.mockReset();
    headersMock.mockReset();
    redirectMock.mockClear();
    headersMock.mockResolvedValue(new Headers({ host: "localhost:3000" }));
  });

  it("preserves /admin in emailRedirectTo and the confirmation redirect", async () => {
    const signInWithOtp = vi.fn().mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({ auth: { signInWithOtp } });

    await expect(
      requestMagicLink(
        makeFormData({
          mode: "entrar",
          email: "admin@example.test",
          next: "/admin",
        }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/entrar?enviado=1&next=%2Fadmin");

    expect(signInWithOtp).toHaveBeenCalledWith({
      email: "admin@example.test",
      options: {
        shouldCreateUser: false,
        data: undefined,
        emailRedirectTo: expect.stringMatching(/\/auth\/callback\?next=%2Fadmin$/),
      },
    });
  });

  it("sanitizes unsafe next values to /cuenta in emailRedirectTo and confirmation redirect", async () => {
    const signInWithOtp = vi.fn().mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({ auth: { signInWithOtp } });

    await expect(
      requestMagicLink(
        makeFormData({
          mode: "entrar",
          email: "user@example.test",
          next: "//evil.example",
        }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/entrar?enviado=1");

    expect(signInWithOtp).toHaveBeenCalledWith({
      email: "user@example.test",
      options: {
        shouldCreateUser: false,
        data: undefined,
        emailRedirectTo: expect.stringMatching(/\/auth\/callback\?next=%2Fcuenta$/),
      },
    });
  });

  it("preserves next on sign-up confirmation redirect", async () => {
    const signInWithOtp = vi.fn().mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({ auth: { signInWithOtp } });

    await expect(
      requestMagicLink(
        makeFormData({
          mode: "crear",
          email: "new@example.test",
          birth_year: "2004",
          age_ok: "on",
          next: "/cuenta/alertas",
        }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/entrar?modo=crear&enviado=1&next=%2Fcuenta%2Falertas");
  });
});
