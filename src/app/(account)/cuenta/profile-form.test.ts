import { beforeEach, describe, expect, it, vi } from "vitest";
import { INDUSTRY_META } from "../../../../content/catalog-meta";
import { normalizeSelectedIndustries, parseProfileForm } from "./profile-form";

class RedirectError extends Error {
  constructor(public readonly url: string) {
    super(`NEXT_REDIRECT:${url}`);
  }
}

const redirectMock = vi.fn((url: string): never => {
  throw new RedirectError(url);
});
const revalidatePathMock = vi.fn();
const createClientMock = vi.fn();

vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirectMock(url),
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => revalidatePathMock(...args),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: () => createClientMock(),
}));

import { completeOnboarding, updateProfile } from "./actions";

const ALL_SLUGS = INDUSTRY_META.map((industry) => industry.slug);

function makeSupabaseMock(onboardedAt: string | null = null) {
  const insertMock = vi.fn(async () => ({ error: null }));
  const eqMock = vi.fn(async () => ({ error: null }));
  const updateMock = vi.fn(() => ({ eq: eqMock }));
  const maybeSingleMock = vi.fn(async () => ({ data: { onboarded_at: onboardedAt }, error: null }));
  const selectEqMock = vi.fn(() => ({ maybeSingle: maybeSingleMock }));
  const selectMock = vi.fn(() => ({ eq: selectEqMock }));
  const fromMock = vi.fn((table: string) => {
    if (table === "consents") return { insert: insertMock };
    if (table === "profiles") return { select: selectMock, update: updateMock };
    return {};
  });
  return {
    client: {
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: "user-1" } } })) },
      from: fromMock,
    },
    insertMock,
    updateMock,
    eqMock,
    fromMock,
  };
}

describe("parseProfileForm", () => {
  it("accepts all seven canonical Spanish industry slugs", () => {
    const fd = new FormData();
    fd.set("display_name", "  Lucía Martín  ");
    fd.set("degree", "Doble grado en ADE y Derecho");
    for (const slug of ALL_SLUGS) {
      fd.append("target_industries", slug);
    }

    const result = parseProfileForm(fd);
    expect(result).toEqual({
      ok: true,
      data: {
        display_name: "Lucía Martín",
        degree: "Doble grado en ADE y Derecho",
        target_industries: ALL_SLUGS,
      },
    });
  });

  it("allows empty industry selections and deduplicates repeated canonical slugs", () => {
    const empty = parseProfileForm(new FormData());
    expect(empty).toEqual({
      ok: true,
      data: { display_name: null, degree: null, target_industries: [] },
    });

    const dupes = new FormData();
    dupes.append("target_industries", "consultoria");
    dupes.append("target_industries", "banca-de-inversion");
    dupes.append("target_industries", "consultoria");
    expect(parseProfileForm(dupes)).toEqual({
      ok: true,
      data: {
        display_name: null,
        degree: null,
        target_industries: ["consultoria", "banca-de-inversion"],
      },
    });
  });

  it("rejects unknown, accented, comma-separated, or legacy values instead of dropping them", () => {
    const invalidInputs = [
      "banca",
      "Consultoría",
      "consultoria, banca",
      "consulting",
      "",
      "sector-desconocido",
    ];
    for (const bad of invalidInputs) {
      const fd = new FormData();
      fd.append("target_industries", "consultoria");
      fd.append("target_industries", bad);
      expect(parseProfileForm(fd), `expected "${bad}" to be rejected`).toEqual({
        ok: false,
        error: "sectores",
      });
    }
  });
});

describe("normalizeSelectedIndustries", () => {
  it("maps canonical Spanish slugs and legacy English DB slugs accurately", () => {
    const selected = normalizeSelectedIndustries([
      "consultoria",
      "consulting",
      "ai",
      "investment-banking",
      "entrepreneurship",
      "big-law",
      "unknown-value",
    ]);
    expect(Array.from(selected)).toEqual([
      "consultoria",
      "inteligencia-artificial",
      "banca-de-inversion",
      "emprendimiento",
      "big-law",
    ]);
  });

  it("returns an empty set for null or undefined", () => {
    expect(normalizeSelectedIndustries(null).size).toBe(0);
    expect(normalizeSelectedIndustries(undefined).size).toBe(0);
  });
});

describe("account profile server actions", () => {
  beforeEach(() => {
    redirectMock.mockClear();
    revalidatePathMock.mockClear();
    createClientMock.mockReset();
  });

  it("completeOnboarding persists all seven canonical Spanish slugs", async () => {
    const sb = makeSupabaseMock();
    createClientMock.mockResolvedValue(sb.client);

    const fd = new FormData();
    fd.set("accept_terms", "on");
    fd.set("display_name", "Lucía");
    for (const slug of ALL_SLUGS) {
      fd.append("target_industries", slug);
    }

    await expect(completeOnboarding(fd)).rejects.toThrow("NEXT_REDIRECT:/cuenta");
    expect(sb.insertMock).toHaveBeenCalledTimes(1);
    expect(sb.updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        display_name: "Lucía",
        target_industries: ALL_SLUGS,
      }),
    );
  });

  it("completeOnboarding rejects invalid industries without mutating consents or profiles", async () => {
    const sb = makeSupabaseMock();
    createClientMock.mockResolvedValue(sb.client);

    const fd = new FormData();
    fd.set("accept_terms", "on");
    fd.append("target_industries", "banca");

    await expect(completeOnboarding(fd)).rejects.toThrow(
      "NEXT_REDIRECT:/cuenta/bienvenida?error=sectores",
    );
    expect(sb.insertMock).not.toHaveBeenCalled();
    expect(sb.updateMock).not.toHaveBeenCalled();
  });

  it("updateProfile persists all seven canonical Spanish slugs and redirects with guardado=1", async () => {
    const sb = makeSupabaseMock();
    createClientMock.mockResolvedValue(sb.client);

    const fd = new FormData();
    for (const slug of ALL_SLUGS) {
      fd.append("target_industries", slug);
    }

    await expect(updateProfile(fd)).rejects.toThrow("NEXT_REDIRECT:/cuenta?guardado=1");
    expect(sb.updateMock).toHaveBeenCalledWith({
      display_name: null,
      degree: null,
      target_industries: ALL_SLUGS,
    });
    expect(revalidatePathMock).toHaveBeenCalledWith("/cuenta");
  });

  it("updateProfile rejects invalid industries without overwriting profile or showing guardado=1", async () => {
    const sb = makeSupabaseMock();
    createClientMock.mockResolvedValue(sb.client);

    const fd = new FormData();
    fd.append("target_industries", "Consultoría");

    await expect(updateProfile(fd)).rejects.toThrow("NEXT_REDIRECT:/cuenta?error=sectores");
    expect(sb.updateMock).not.toHaveBeenCalled();
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });
});
