import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { INDUSTRY_META } from "../../../../content/catalog-meta";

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
  LEGAL_VERSIONS: { privacy: "2026-10", terms: "2026-10" },
}));

import BienvenidaPage from "./bienvenida/page";
import CuentaPage from "./page";

function makeAccountClient(
  targetIndustries: string[] | null,
  onboardedAt: string | null = "2026-10-01T10:00:00.000Z",
) {
  const tables: Record<string, { data: unknown; error: null; count?: number | null }> = {
    profiles: {
      data: {
        display_name: "Lucía",
        degree: "ADE",
        target_industries: targetIndustries,
        onboarded_at: onboardedAt,
      },
      error: null,
    },
    applications: { data: [], error: null },
    saved_items: { data: [], count: 0, error: null },
    alert_subscriptions: { data: null, error: null },
  };

  const makeChain = (table: string) => {
    const res = tables[table] ?? { data: null, error: null, count: null };
    const chain: Record<string, unknown> = {
      select: () => chain,
      eq: () => chain,
      order: () => chain,
      limit: () => chain,
      maybeSingle: () => Promise.resolve(res),
      then: (onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) =>
        Promise.resolve(res).then(onFulfilled, onRejected),
    };
    return chain;
  };

  return {
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: { id: "user-1", email: "lucia@example.test" } },
      })),
    },
    from: vi.fn((table: string) => makeChain(table)),
  };
}

describe("BienvenidaPage", () => {
  beforeEach(() => {
    createServerClientMock.mockReset();
    redirectMock.mockClear();
    createServerClientMock.mockReturnValue(makeAccountClient([], null));
  });

  it("renders all seven canonical Spanish industry checkboxes inside a fieldset", async () => {
    const html = renderToStaticMarkup(await BienvenidaPage({ searchParams: Promise.resolve({}) }));

    expect(html).toContain("<fieldset");
    expect(html).toContain("Sectores que te interesan");
    for (const industry of INDUSTRY_META) {
      expect(html).toContain(`name="target_industries"`);
      expect(html).toContain(`value="${industry.slug}"`);
      expect(html).toContain(industry.title);
    }
    expect(html).not.toContain('placeholder="consultoria, banca"');
  });

  it("links to /legal/privacidad and /legal/terminos with zero anchor elements inside label", async () => {
    const html = renderToStaticMarkup(await BienvenidaPage({ searchParams: Promise.resolve({}) }));

    expect(html).toContain('name="accept_terms"');
    expect(html).toContain('href="/legal/privacidad"');
    expect(html).toContain('href="/legal/terminos"');

    const labels = html.match(/<label\b[^>]*>[\s\S]*?<\/label>/g) ?? [];
    expect(labels.length).toBeGreaterThan(0);
    for (const label of labels) {
      expect(label).not.toContain("<a ");
    }
  });

  it("renders an alert notice for ?error=sectores", async () => {
    const html = renderToStaticMarkup(
      await BienvenidaPage({ searchParams: Promise.resolve({ error: "sectores" }) }),
    );
    expect(html).toContain("Algún sector seleccionado no es válido");
  });
});

describe("CuentaPage profile industry checkboxes", () => {
  beforeEach(() => {
    createServerClientMock.mockReset();
    redirectMock.mockClear();
  });

  it("pre-checks stored canonical Spanish slugs and legacy English DB slugs", async () => {
    createServerClientMock.mockReturnValue(
      makeAccountClient(["consultoria", "investment-banking", "ai"]),
    );

    const html = renderToStaticMarkup(await CuentaPage({ searchParams: Promise.resolve({}) }));

    const checkedMatches =
      html.match(/<input[^>]*name="target_industries"[^>]*checked=""[^>]*>/g) ?? [];
    const checkedValues = checkedMatches
      .map((tag) => tag.match(/value="([^"]+)"/)?.[1])
      .filter(Boolean);

    expect(checkedValues).toEqual(["consultoria", "inteligencia-artificial", "banca-de-inversion"]);
  });

  it("renders an alert notice on ?error=sectores without showing Cambios guardados.", async () => {
    createServerClientMock.mockReturnValue(makeAccountClient(["consultoria"]));

    const html = renderToStaticMarkup(
      await CuentaPage({ searchParams: Promise.resolve({ error: "sectores" }) }),
    );
    expect(html).toContain("Algún sector seleccionado no es válido");
    expect(html).not.toContain("Cambios guardados.");
  });
});
