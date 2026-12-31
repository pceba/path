import { describe, expect, it } from "vitest";
import { INDUSTRIES } from "../../../content/catalog";
import { ROUTES } from "../ui/site-data";
import { groupSlug } from "./CommandPalette";
import { buildPaletteItems, normalize, searchPalette } from "./palette-data";

const items = buildPaletteItems();

describe("command palette data", () => {
  it("covers the four pillars, every industry, the account and the legal pages", () => {
    const groups = new Set(items.map((i) => i.group));
    expect(groups).toEqual(
      new Set([
        "Empezar",
        "Industrias",
        "Guías de industria",
        "Preparación",
        "Oportunidades",
        "Empresas",
        "Comunidad",
        "Cuenta",
        "Legal",
        "Acciones",
      ]),
    );
    expect(items.filter((i) => i.id.startsWith("industry-"))).toHaveLength(INDUSTRIES.length);
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
  });

  it("indexes every live route of the tree and omits unlaunched stubs", () => {
    // Old paths that now redirect (cv, practice, week), the home, and unlaunched community stubs
    // are intentionally excluded from the command palette.
    const skip = new Set([
      "home",
      "cv",
      "practice",
      "week",
      "consulting",
      "communityQuestions",
      "peerPractice",
      "universities",
      "accountPractice",
    ]);
    const hrefs = new Set(items.map((i) => i.href));
    for (const [name, href] of Object.entries(ROUTES)) {
      if (skip.has(name)) continue;
      expect(hrefs.has(href), `${name} (${href}) is in the palette`).toBe(true);
    }
    for (const stub of [
      ROUTES.communityQuestions,
      ROUTES.peerPractice,
      ROUTES.universities,
      ROUTES.accountPractice,
    ]) {
      expect(hrefs.has(stub), `${stub} is excluded from the palette`).toBe(false);
    }
  });

  it("gives every item a target or an action id", () => {
    for (const i of items) expect(i.href ?? i.id).toBeTruthy();
  });

  it("shows no status badge and no em dash or middle dot", () => {
    for (const i of items) {
      expect(`${i.title} ${i.hint}`).not.toMatch(/En preparación|Pronto|[—·]/);
    }
  });
});

describe("searchPalette", () => {
  it("ignores accents and case", () => {
    expect(normalize("Preparación")).toBe("preparacion");
    const hits = searchPalette(items, "PREPARACION");
    expect(hits.some((h) => h.href === ROUTES.prep)).toBe(true);
  });

  it("ranks a title that starts with the query first", () => {
    expect(searchPalette(items, "banca")[0]?.id).toBe("industry-banca-de-inversion");
  });

  it("requires every word to match", () => {
    const hits = searchPalette(items, "banca proceso");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]?.href).toBe("/industrias/banca-de-inversion/proceso");
    expect(searchPalette(items, "zzzz qqqq")).toEqual([]);
  });

  it("finds a firm by its name or by the name people use", () => {
    expect(searchPalette(items, "deloitte")[0]?.href).toBe("/empresas/deloitte");
    expect(searchPalette(items, "bcg")[0]?.href).toBe("/empresas/bcg");
    expect(searchPalette(items, "uria")[0]?.href).toBe("/empresas/uria-menendez");
  });

  it("finds tools by the words people use", () => {
    expect(searchPalette(items, "curriculum")[0]?.href).toBeTruthy();
    expect(searchPalette(items, "kanban").some((h) => h.href === ROUTES.tracker)).toBe(true);
    expect(searchPalette(items, "login").some((h) => h.href === ROUTES.signIn)).toBe(true);
  });
});

describe("groupSlug", () => {
  it("slugifies accented and multi-word group names without spaces", () => {
    expect(groupSlug("Guías de industria")).toBe("guias-de-industria");
    expect(groupSlug("Preparación")).toBe("preparacion");
    expect(groupSlug("  Guías / Industria! ")).toBe("guias-industria");
  });

  it("produces unique, whitespace-free IDs for every palette group", () => {
    const groups = [...new Set(items.map((i) => i.group))];
    const slugs = groups.map((g) => groupSlug(g));
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
    expect(new Set(slugs).size).toBe(groups.length);
  });
});
