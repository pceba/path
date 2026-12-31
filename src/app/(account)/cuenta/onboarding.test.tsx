import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

class RedirectError extends Error {
  constructor(public readonly url: string) {
    super(`NEXT_REDIRECT:${url}`);
  }
}

const redirectMock = vi.fn((url: string): never => {
  throw new RedirectError(url);
});

vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirectMock(url),
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [],
    set: () => {},
  }),
}));

const createServerClientMock = vi.fn();
vi.mock("@supabase/ssr", () => ({
  createServerClient: (...args: unknown[]) => createServerClientMock(...args),
}));

vi.mock("@/lib/supabase/env", () => ({
  getSupabaseEnv: () => ({ url: "https://example.supabase.co", anonKey: "anon-key" }),
  LEGAL_VERSIONS: { privacy: "2026-10", terms: "2026-10" },
}));

import { completeOnboarding } from "./actions";
import AlertasPage from "./alertas/page";
import BienvenidaPage from "./bienvenida/page";
import { GET as exportAccountData } from "./exportar/route";
import GuardadosPage from "./guardados/page";
import { onboardingRedirectUrl, sanitizeAccountNext } from "./onboarding";
import CuentaPage from "./page";
import PracticaCuentaPage from "./practica/page";

type QueryResponse = { data: unknown; error?: unknown; count?: number | null };

function createMockSupabase(opts: {
  user: { id: string; email: string; created_at?: string } | null;
  tables?: Record<string, QueryResponse>;
}) {
  const getUser = vi.fn(async () => ({ data: { user: opts.user } }));
  const inserts: Array<{ table: string; payload: unknown }> = [];
  const updates: Array<{ table: string; payload: unknown }> = [];

  const makeChain = (table: string) => {
    const res = opts.tables?.[table] ?? { data: null, error: null, count: null };
    const chain: Record<string, unknown> = {
      select: () => chain,
      eq: () => chain,
      order: () => chain,
      limit: () => chain,
      maybeSingle: () => Promise.resolve(res),
      insert: vi.fn((payload: unknown) => {
        inserts.push({ table, payload });
        return Promise.resolve({ error: null });
      }),
      update: vi.fn((payload: unknown) => {
        updates.push({ table, payload });
        return { eq: vi.fn(async () => ({ error: null })) };
      }),
      then: (onFulfilled: (v: QueryResponse) => unknown, onRejected?: (e: unknown) => unknown) =>
        Promise.resolve(res).then(onFulfilled, onRejected),
    };
    return chain;
  };

  const client = {
    auth: { getUser },
    from: vi.fn((table: string) => makeChain(table)),
  };

  return { client, getUser, inserts, updates };
}

describe("sanitizeAccountNext", () => {
  it("allows safe single-slash internal /cuenta paths and query strings", () => {
    expect(sanitizeAccountNext("/cuenta")).toBe("/cuenta");
    expect(sanitizeAccountNext("/cuenta/alertas")).toBe("/cuenta/alertas");
    expect(sanitizeAccountNext("/cuenta/alertas?paso=2")).toBe("/cuenta/alertas?paso=2");
    expect(sanitizeAccountNext("/cuenta/guardados")).toBe("/cuenta/guardados");
    expect(sanitizeAccountNext("/cuenta/practica")).toBe("/cuenta/practica");
  });

  it("rejects /cuenta/bienvenida as a return target", () => {
    expect(sanitizeAccountNext("/cuenta/bienvenida")).toBe("/cuenta");
    expect(sanitizeAccountNext("/cuenta/bienvenida/")).toBe("/cuenta");
    expect(sanitizeAccountNext("/cuenta/bienvenida?error=terminos")).toBe("/cuenta");
    expect(sanitizeAccountNext("/cuenta/bienvenida/paso-2")).toBe("/cuenta");
    expect(sanitizeAccountNext("/cuenta/BIENVENIDA")).toBe("/cuenta");
  });

  it("rejects open redirects, protocol prefixes, double slashes, traversal, and non-strings", () => {
    const unsafeValues: unknown[] = [
      null,
      undefined,
      "",
      "   ",
      " /cuenta/alertas",
      123,
      "https://evil.com/cuenta",
      "http://evil.com/cuenta/alertas",
      "//evil.com/cuenta",
      "/cuenta//evil.com",
      "/cuenta\\alertas",
      "/cuenta/../admin",
      "/cuenta/%2e%2e/admin",
      "/cuenta-evil",
      "/cuenta@evil.com",
      "/entrar",
      "/admin",
      "javascript:alert(1)",
      "/cuenta/alertas\nSet-Cookie: a=b",
    ];
    for (const value of unsafeValues) {
      expect(sanitizeAccountNext(value), `expected ${String(value)} to fall back`).toBe("/cuenta");
    }
  });

  it("builds onboardingRedirectUrl preserving validated next and optional error", () => {
    expect(onboardingRedirectUrl("/cuenta")).toBe("/cuenta/bienvenida?next=%2Fcuenta");
    expect(onboardingRedirectUrl("/cuenta/alertas")).toBe(
      "/cuenta/bienvenida?next=%2Fcuenta%2Falertas",
    );
    expect(onboardingRedirectUrl("https://evil.com")).toBe("/cuenta/bienvenida?next=%2Fcuenta");
    expect(onboardingRedirectUrl("/cuenta", "terminos")).toBe("/cuenta/bienvenida?error=terminos");
    expect(onboardingRedirectUrl("/cuenta/alertas", "terminos")).toBe(
      "/cuenta/bienvenida?error=terminos&next=%2Fcuenta%2Falertas",
    );
  });
});

describe("shared server onboarding guard across /cuenta routes", () => {
  beforeEach(() => {
    createServerClientMock.mockReset();
    redirectMock.mockClear();
  });

  it("redirects un-onboarded signed-in visits to /cuenta, /cuenta/alertas, /cuenta/guardados, and /cuenta/practica", async () => {
    const unonboardedProfile = {
      data: {
        display_name: null,
        degree: null,
        target_industries: null,
        birth_year: 2002,
        onboarded_at: null,
      },
      error: null,
    };

    const cases: Array<{ name: string; run: () => Promise<unknown>; expectedNext: string }> = [
      {
        name: "/cuenta",
        run: () => CuentaPage({ searchParams: Promise.resolve({}) }),
        expectedNext: "%2Fcuenta",
      },
      {
        name: "/cuenta/alertas",
        run: () => AlertasPage({ searchParams: Promise.resolve({}) }),
        expectedNext: "%2Fcuenta%2Falertas",
      },
      {
        name: "/cuenta/guardados",
        run: () => GuardadosPage(),
        expectedNext: "%2Fcuenta%2Fguardados",
      },
      {
        name: "/cuenta/practica",
        run: () => PracticaCuentaPage(),
        expectedNext: "%2Fcuenta%2Fpractica",
      },
    ];

    for (const c of cases) {
      const mock = createMockSupabase({
        user: { id: "user-new", email: "nuevo@example.test" },
        tables: { profiles: unonboardedProfile },
      });
      createServerClientMock.mockReturnValue(mock.client);

      await expect(c.run(), `route ${c.name} should redirect to bienvenida`).rejects.toThrow(
        `NEXT_REDIRECT:/cuenta/bienvenida?next=${c.expectedNext}`,
      );
    }
  });

  it("renders /cuenta/alertas and /cuenta/practica normally for onboarded users", async () => {
    const mock = createMockSupabase({
      user: { id: "user-ok", email: "ana@example.test" },
      tables: {
        profiles: {
          data: { birth_year: 2000, onboarded_at: "2026-10-01T10:00:00.000Z" },
          error: null,
        },
        alert_subscriptions: { data: null, error: null },
      },
    });
    createServerClientMock.mockReturnValue(mock.client);

    const alertasHtml = renderToStaticMarkup(
      await AlertasPage({ searchParams: Promise.resolve({}) }),
    );
    expect(alertasHtml).toContain("Avisos por email");

    const practicaHtml = renderToStaticMarkup(await PracticaCuentaPage());
    expect(practicaHtml).toContain("Práctica en pareja (18+)");
  });

  it("keeps /cuenta/exportar accessible for signed-in un-onboarded users", async () => {
    const mock = createMockSupabase({
      user: { id: "user-new", email: "nuevo@example.test", created_at: "2026-12-01T00:00:00.000Z" },
      tables: {
        profiles: { data: { id: "user-new", onboarded_at: null }, error: null },
      },
    });
    createServerClientMock.mockReturnValue(mock.client);

    const response = await exportAccountData();
    expect(response.status).toBe(200);
    const json = (await response.json()) as {
      account: { email: string };
      profile: { onboarded_at: null };
    };
    expect(json.account.email).toBe("nuevo@example.test");
    expect(json.profile.onboarded_at).toBeNull();
  });
});

describe("BienvenidaPage auth and revisit behavior", () => {
  beforeEach(() => {
    createServerClientMock.mockReset();
    redirectMock.mockClear();
  });

  it("redirects signed-out visitors to /entrar", async () => {
    const mock = createMockSupabase({ user: null });
    createServerClientMock.mockReturnValue(mock.client);

    await expect(BienvenidaPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      "NEXT_REDIRECT:/entrar",
    );
    expect(mock.client.from).not.toHaveBeenCalled();
  });

  it("redirects already-onboarded visitors to /cuenta by default", async () => {
    const mock = createMockSupabase({
      user: { id: "user-1", email: "ana@example.test" },
      tables: {
        profiles: { data: { onboarded_at: "2026-10-01T10:00:00.000Z" }, error: null },
      },
    });
    createServerClientMock.mockReturnValue(mock.client);

    await expect(BienvenidaPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      "NEXT_REDIRECT:/cuenta",
    );
  });

  it("redirects already-onboarded visitors to validated next and falls back for unsafe next", async () => {
    const mock = createMockSupabase({
      user: { id: "user-1", email: "ana@example.test" },
      tables: {
        profiles: { data: { onboarded_at: "2026-10-01T10:00:00.000Z" }, error: null },
      },
    });
    createServerClientMock.mockReturnValue(mock.client);

    await expect(
      BienvenidaPage({ searchParams: Promise.resolve({ next: "/cuenta/alertas" }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/cuenta/alertas");

    await expect(
      BienvenidaPage({ searchParams: Promise.resolve({ next: "https://evil.com" }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/cuenta");

    await expect(
      BienvenidaPage({ searchParams: Promise.resolve({ next: "/cuenta/bienvenida" }) }),
    ).rejects.toThrow("NEXT_REDIRECT:/cuenta");
  });

  it("renders a hidden next input with the sanitized return path for un-onboarded users", async () => {
    const mock = createMockSupabase({
      user: { id: "user-new", email: "nuevo@example.test" },
      tables: {
        profiles: { data: { onboarded_at: null }, error: null },
      },
    });
    createServerClientMock.mockReturnValue(mock.client);

    const html = renderToStaticMarkup(
      await BienvenidaPage({ searchParams: Promise.resolve({ next: "/cuenta/alertas" }) }),
    );
    expect(html).toContain('<input type="hidden" name="next" value="/cuenta/alertas"/>');

    const unsafeHtml = renderToStaticMarkup(
      await BienvenidaPage({ searchParams: Promise.resolve({ next: "//evil.com" }) }),
    );
    expect(unsafeHtml).toContain('<input type="hidden" name="next" value="/cuenta"/>');
  });
});

describe("completeOnboarding return redirect and idempotency", () => {
  beforeEach(() => {
    createServerClientMock.mockReset();
    redirectMock.mockClear();
  });

  it("records consent, marks onboarded, and redirects to validated next=/cuenta/alertas", async () => {
    const mock = createMockSupabase({
      user: { id: "user-new", email: "nuevo@example.test" },
      tables: {
        profiles: { data: { onboarded_at: null }, error: null },
      },
    });
    createServerClientMock.mockReturnValue(mock.client);

    const fd = new FormData();
    fd.set("accept_terms", "on");
    fd.set("display_name", "Ana");
    fd.set("next", "/cuenta/alertas");

    await expect(completeOnboarding(fd)).rejects.toThrow("NEXT_REDIRECT:/cuenta/alertas");
    expect(mock.inserts).toHaveLength(1);
    expect(mock.inserts[0]?.table).toBe("consents");
    expect(mock.updates).toHaveLength(1);
    expect(mock.updates[0]?.table).toBe("profiles");
    expect(mock.updates[0]?.payload).toMatchObject({
      display_name: "Ana",
      onboarded_at: expect.any(String),
    });
  });

  it("preserves validated next through validation error redirects", async () => {
    const mock = createMockSupabase({
      user: { id: "user-new", email: "nuevo@example.test" },
      tables: {
        profiles: { data: { onboarded_at: null }, error: null },
      },
    });
    createServerClientMock.mockReturnValue(mock.client);

    const noTerms = new FormData();
    noTerms.set("next", "/cuenta/alertas");
    await expect(completeOnboarding(noTerms)).rejects.toThrow(
      "NEXT_REDIRECT:/cuenta/bienvenida?error=terminos&next=%2Fcuenta%2Falertas",
    );

    const badSector = new FormData();
    badSector.set("accept_terms", "on");
    badSector.set("next", "/cuenta/guardados");
    badSector.append("target_industries", "invalido");
    await expect(completeOnboarding(badSector)).rejects.toThrow(
      "NEXT_REDIRECT:/cuenta/bienvenida?error=sectores&next=%2Fcuenta%2Fguardados",
    );

    expect(mock.inserts).toHaveLength(0);
    expect(mock.updates).toHaveLength(0);
  });

  it("is idempotent for already-onboarded users: leaves profiles and consents unchanged and redirects safely", async () => {
    const mock = createMockSupabase({
      user: { id: "user-1", email: "ana@example.test" },
      tables: {
        profiles: { data: { onboarded_at: "2026-10-01T10:00:00.000Z" }, error: null },
      },
    });
    createServerClientMock.mockReturnValue(mock.client);

    const staleForm = new FormData();
    staleForm.set("accept_terms", "on");
    staleForm.set("display_name", "");
    staleForm.set("next", "/cuenta/practica");

    await expect(completeOnboarding(staleForm)).rejects.toThrow("NEXT_REDIRECT:/cuenta/practica");
    expect(mock.inserts).toHaveLength(0);
    expect(mock.updates).toHaveLength(0);

    const unsafeForm = new FormData();
    unsafeForm.set("next", "https://evil.com");
    await expect(completeOnboarding(unsafeForm)).rejects.toThrow("NEXT_REDIRECT:/cuenta");
    expect(mock.inserts).toHaveLength(0);
    expect(mock.updates).toHaveLength(0);
  });
});
