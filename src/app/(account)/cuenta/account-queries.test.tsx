import type { SupabaseClient } from "@supabase/supabase-js";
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
}));

import AlertasPage from "./alertas/page";
import CuentaPage from "./page";
import GuardadosPage from "./guardados/page";
import { importSaved, savePosting, unsavePosting } from "@/lib/saved/actions";
import { fetchSavedItems } from "@/lib/saved/query";

type Deferred<T> = {
  promise: Promise<T>;
  resolve: (value: T) => void;
};

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

type QueryResponse = { data: unknown; error?: unknown; count?: number | null };

/**
 * Builds a fake Supabase client that records every `auth.getUser()` call and tracks concurrent
 * PostgREST `from(table)` dispatches. When `barrierCount` is set, query promises stay pending
 * until at least `barrierCount` queries have been dispatched simultaneously, so any sequential
 * waterfall fails deterministically.
 */
function createFakeSupabase(opts: {
  user: { id: string; email: string } | null;
  tables?: Record<string, QueryResponse>;
  barrierCount?: number;
}) {
  const getUser = vi.fn(async () => ({ data: { user: opts.user } }));
  const startedTables: string[] = [];
  let inFlight = 0;
  let maxConcurrent = 0;
  const pending: Array<{ table: string; d: Deferred<QueryResponse> }> = [];

  const releaseIfReady = () => {
    if (!opts.barrierCount || pending.length < opts.barrierCount) return;
    while (pending.length > 0) {
      const next = pending.shift()!;
      inFlight--;
      next.d.resolve(opts.tables?.[next.table] ?? { data: null, error: null, count: null });
    }
  };

  const execute = (table: string): Promise<QueryResponse> => {
    startedTables.push(table);
    inFlight++;
    if (inFlight > maxConcurrent) maxConcurrent = inFlight;

    if (opts.barrierCount) {
      const d = deferred<QueryResponse>();
      pending.push({ table, d });
      releaseIfReady();
      return d.promise;
    }

    const res = opts.tables?.[table] ?? { data: null, error: null, count: null };
    return Promise.resolve().then(() => {
      inFlight--;
      return res;
    });
  };

  const makeChain = (table: string) => {
    const chain: Record<string, unknown> = {
      select: () => chain,
      eq: () => chain,
      order: () => chain,
      limit: () => chain,
      maybeSingle: () => execute(table),
      insert: () => execute(table),
      upsert: () => execute(table),
      delete: () => chain,
      then: (onFulfilled: (v: QueryResponse) => unknown, onRejected?: (e: unknown) => unknown) =>
        execute(table).then(onFulfilled, onRejected),
    };
    return chain;
  };

  const client = {
    auth: { getUser },
    from: vi.fn((table: string) => makeChain(table)),
  };

  return {
    client,
    getUser,
    startedTables,
    getMaxConcurrent: () => maxConcurrent,
  };
}

describe("CuentaPage query batching", () => {
  beforeEach(() => {
    createServerClientMock.mockReset();
    redirectMock.mockClear();
  });

  it("dispatches profiles, applications, saved_items, and alert_subscriptions in 1 parallel batch", async () => {
    const fake = createFakeSupabase({
      user: { id: "user-1", email: "ana@example.test" },
      barrierCount: 4,
      tables: {
        profiles: {
          data: {
            display_name: "Ana",
            degree: "ADE",
            target_industries: ["consultoria"],
            onboarded_at: "2026-10-01T10:00:00.000Z",
          },
          error: null,
        },
        applications: {
          data: [
            {
              id: "app-1",
              firm: "Bain",
              stage: "enviada",
              next_step: "Caso online",
              next_step_on: null,
            },
          ],
          error: null,
        },
        saved_items: {
          data: [
            {
              ref: "https://example.test/jobs/1",
              data: { title: "Associate Intern", company: "McKinsey" },
            },
            {
              ref: "javascript:alert(1)",
              data: { title: "Invalid row", company: "Bad" },
            },
          ],
          count: 1,
          error: null,
        },
        alert_subscriptions: {
          data: { active: true },
          error: null,
        },
      },
    });
    createServerClientMock.mockReturnValue(fake.client);

    const element = await Promise.race([
      CuentaPage({ searchParams: Promise.resolve({}) }),
      new Promise<never>((_, reject) =>
        setTimeout(
          () =>
            reject(
              new Error(
                `Sequential query waterfall detected; only started: ${fake.startedTables.join(", ")}`,
              ),
            ),
          500,
        ),
      ),
    ]);

    expect(fake.getUser).toHaveBeenCalledTimes(1);
    expect(fake.startedTables).toHaveLength(4);
    expect(new Set(fake.startedTables)).toEqual(
      new Set(["profiles", "applications", "saved_items", "alert_subscriptions"]),
    );
    expect(fake.getMaxConcurrent()).toBe(4);

    const html = renderToStaticMarkup(element);
    expect(html).toContain("Hola, Ana");
    expect(html).toContain("ana@example.test");
    expect(html).toContain("Associate Intern");
    expect(html).not.toContain("Invalid row");
    expect(html).toContain("Activas");
    expect(html).toContain("Tus sectores");
    expect(html).toContain('href="/industrias/consultoria"');
    expect(html).toContain('href="/ofertas?mis_sectores=1"');
    expect(html).toContain('href="/encaje"');
    expect(html).toContain('href="/cuenta/alertas"');
  });

  it("redirects to /cuenta/bienvenida when profile.onboarded_at is missing", async () => {
    const fake = createFakeSupabase({
      user: { id: "user-2", email: "nuevo@example.test" },
      barrierCount: 4,
      tables: {
        profiles: {
          data: { display_name: null, degree: null, target_industries: null, onboarded_at: null },
          error: null,
        },
      },
    });
    createServerClientMock.mockReturnValue(fake.client);

    await expect(CuentaPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      "NEXT_REDIRECT:/cuenta/bienvenida",
    );
    expect(fake.getMaxConcurrent()).toBe(4);
  });

  it("renders empty-state fallbacks when secondary tables return null", async () => {
    const fake = createFakeSupabase({
      user: { id: "user-3", email: "empty@example.test" },
      barrierCount: 4,
      tables: {
        profiles: {
          data: {
            display_name: null,
            degree: null,
            target_industries: null,
            onboarded_at: "2026-10-01T10:00:00.000Z",
          },
          error: null,
        },
        applications: { data: null, error: { message: "missing" } },
        saved_items: { data: null, count: null, error: { message: "missing" } },
        alert_subscriptions: { data: null, error: { message: "missing" } },
      },
    });
    createServerClientMock.mockReturnValue(fake.client);

    const html = renderToStaticMarkup(await CuentaPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("Añadir la primera");
    expect(html).toContain("Ver guardadas");
    expect(html).toContain("Activar alertas");
    expect(html).not.toContain("Tus sectores");
  });
});

describe("AlertasPage onboarding sector hydration", () => {
  beforeEach(() => {
    createServerClientMock.mockReset();
    redirectMock.mockClear();
  });

  it("pre-checks saved onboarding sectors with a Spanish notice on Step 2 when no subscription or URL industry exists", async () => {
    const fake = createFakeSupabase({
      user: { id: "user-1", email: "ana@example.test" },
      barrierCount: 2,
      tables: {
        profiles: {
          data: {
            onboarded_at: "2026-10-01T10:00:00.000Z",
            target_industries: ["consultoria", "banca-de-inversion"],
          },
          error: null,
        },
        alert_subscriptions: { data: null, error: null },
      },
    });
    createServerClientMock.mockReturnValue(fake.client);

    const html = renderToStaticMarkup(
      await AlertasPage({ searchParams: Promise.resolve({ paso: "2" }) }),
    );
    expect(fake.getMaxConcurrent()).toBe(2);
    expect(html).toContain("Hemos preseleccionado los sectores que elegiste en tu perfil.");
    expect(html).toContain('checked="" value="consultoria"');
    expect(html).toContain('checked="" value="banca-de-inversion"');
    expect(html).not.toContain('checked="" value="big-law"');
  });

  it("honors ?industria= over saved onboarding sectors on Step 2", async () => {
    const fake = createFakeSupabase({
      user: { id: "user-1", email: "ana@example.test" },
      tables: {
        profiles: {
          data: {
            onboarded_at: "2026-10-01T10:00:00.000Z",
            target_industries: ["consultoria", "banca-de-inversion"],
          },
          error: null,
        },
        alert_subscriptions: { data: null, error: null },
      },
    });
    createServerClientMock.mockReturnValue(fake.client);

    const html = renderToStaticMarkup(
      await AlertasPage({ searchParams: Promise.resolve({ paso: "2", industria: "big-law" }) }),
    );
    expect(html).not.toContain("Hemos preseleccionado los sectores que elegiste en tu perfil.");
    expect(html).toContain('checked="" value="big-law"');
    expect(html).not.toContain('checked="" value="consultoria"');
  });

  it("keeps existing alert subscription industries unchanged", async () => {
    const fake = createFakeSupabase({
      user: { id: "user-1", email: "ana@example.test" },
      tables: {
        profiles: {
          data: {
            onboarded_at: "2026-10-01T10:00:00.000Z",
            target_industries: ["consultoria", "banca-de-inversion"],
          },
          error: null,
        },
        alert_subscriptions: {
          data: {
            industries: ["ai"],
            roles: [],
            skills: [],
            locations: [],
            remote: "any",
            active: true,
          },
          error: null,
        },
      },
    });
    createServerClientMock.mockReturnValue(fake.client);

    const html = renderToStaticMarkup(await AlertasPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain('checked="" value="inteligencia-artificial"');
    expect(html).not.toContain('checked="" value="consultoria"');
    expect(html).not.toContain("Hemos preseleccionado los sectores que elegiste en tu perfil.");
  });
});

describe("GuardadosPage single auth check", () => {
  beforeEach(() => {
    createServerClientMock.mockReset();
    redirectMock.mockClear();
  });

  it("calls supabase.auth.getUser() only once per render and renders SavedList", async () => {
    const fake = createFakeSupabase({
      user: { id: "user-1", email: "ana@example.test" },
      tables: {
        profiles: { data: { onboarded_at: "2026-10-01T10:00:00.000Z" }, error: null },
        saved_items: {
          data: [
            {
              id: "s1",
              ref: "https://example.test/jobs/1",
              data: { title: "Analyst", company: "BCG" },
              created_at: "2026-12-01T10:00:00.000Z",
            },
          ],
          error: null,
        },
      },
    });
    createServerClientMock.mockReturnValue(fake.client);

    const html = renderToStaticMarkup(await GuardadosPage());
    expect(createServerClientMock).toHaveBeenCalledTimes(1);
    expect(fake.getUser).toHaveBeenCalledTimes(1);
    expect(html).toContain("Analyst");
    expect(html).toContain("BCG");
  });

  it("renders EmptyState when there are no saved postings", async () => {
    const fake = createFakeSupabase({
      user: { id: "user-1", email: "ana@example.test" },
      tables: {
        profiles: { data: { onboarded_at: "2026-10-01T10:00:00.000Z" }, error: null },
        saved_items: { data: [], error: null },
      },
    });
    createServerClientMock.mockReturnValue(fake.client);

    const html = renderToStaticMarkup(await GuardadosPage());
    expect(fake.getUser).toHaveBeenCalledTimes(1);
    expect(html).toContain("Aún no has guardado ninguna oferta");
  });

  it("renders the error Notice when saved_items cannot be read", async () => {
    const fake = createFakeSupabase({
      user: { id: "user-1", email: "ana@example.test" },
      tables: {
        profiles: { data: { onboarded_at: "2026-10-01T10:00:00.000Z" }, error: null },
        saved_items: { data: null, error: { message: "boom" } },
      },
    });
    createServerClientMock.mockReturnValue(fake.client);

    const html = renderToStaticMarkup(await GuardadosPage());
    expect(fake.getUser).toHaveBeenCalledTimes(1);
    expect(html).toContain("No hemos podido leer tus ofertas guardadas. Recarga la página.");
  });

  it("redirects unauthenticated visitors to /entrar?next=/cuenta/guardados", async () => {
    const fake = createFakeSupabase({ user: null });
    createServerClientMock.mockReturnValue(fake.client);

    await expect(GuardadosPage()).rejects.toThrow("NEXT_REDIRECT:/entrar?next=/cuenta/guardados");
    expect(fake.getUser).toHaveBeenCalledTimes(1);
    expect(fake.client.from).not.toHaveBeenCalled();
  });
});

describe("saved Server Actions authentication", () => {
  beforeEach(() => {
    createServerClientMock.mockReset();
  });

  it("validates authentication on every direct Server Action call", async () => {
    const signedOut = createFakeSupabase({ user: null });
    createServerClientMock.mockReturnValue(signedOut.client);

    expect(
      await savePosting({
        ref: "https://example.test/1",
        data: { title: "Analyst", company: "X" },
      }),
    ).toMatchObject({ signedOut: true });
    expect(await unsavePosting("https://example.test/1")).toMatchObject({ signedOut: true });
    expect(await importSaved([])).toEqual({
      error: "Inicia sesión para guardar en tu cuenta.",
    });

    expect(signedOut.getUser).toHaveBeenCalledTimes(3);
    expect(signedOut.client.from).not.toHaveBeenCalled();
  });

  it("filters malformed rows in fetchSavedItems", async () => {
    const signedIn = createFakeSupabase({
      user: { id: "user-1", email: "ana@example.test" },
      tables: {
        saved_items: {
          data: [
            {
              id: "s1",
              ref: "https://example.test/jobs/1",
              data: { title: "Analyst", company: "BCG" },
              created_at: "2026-12-01T10:00:00.000Z",
            },
            {
              id: "s2",
              ref: "javascript:alert(1)",
              data: { title: "Bad", company: "X" },
              created_at: "2026-12-01T09:00:00.000Z",
            },
          ],
          error: null,
        },
      },
    });

    const rows = await fetchSavedItems(signedIn.client as unknown as SupabaseClient);
    expect(rows).toEqual([
      {
        id: "s1",
        kind: "posting",
        ref: "https://example.test/jobs/1",
        data: { title: "Analyst", company: "BCG" },
        created_at: "2026-12-01T10:00:00.000Z",
      },
    ]);
  });
});
