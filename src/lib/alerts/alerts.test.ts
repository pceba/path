import { describe, expect, it } from "vitest";
import { getIndustry, INDUSTRIES } from "../../../content/catalog";
import { INDUSTRY_LABELS } from "../postings/types";
import { QUIZ_INDUSTRIES } from "../quiz/questions";
import { ALERT_INDUSTRIES, toDbIndustries, toDbIndustry, toUiIndustry } from "./industries";
import {
  alertCityLabel,
  formatAlertCriteria,
  hasOfferCriteria,
  parseAlertFormData,
  parseAlertSearchParams,
  toAlertSearchParams,
} from "./search-params";
import { isToken, LIMITS, splitList, validatePreferences } from "./validate";
import {
  deriveWatchlistPrefill,
  mergeAlertPrefill,
  type AlertFormValues,
  type CalendarProgrammeRef,
} from "./watchlist-prefill";

describe("AI industry name", () => {
  it("is Inteligencia artificial (short IA) everywhere, with the slug unchanged", () => {
    const ai = getIndustry("inteligencia-artificial");
    expect(ai?.title).toBe("Inteligencia artificial");
    expect(ai?.short).toBe("IA");
    expect(ALERT_INDUSTRIES.find((i) => i.db === "ai")?.label).toBe(ai?.title);
    expect(QUIZ_INDUSTRIES.find((i) => i.slug === "inteligencia-artificial")?.label).toBe(
      ai?.title,
    );
    expect(INDUSTRY_LABELS.ai).toBe(ai?.title);
  });
});

describe("industry mapping", () => {
  it("maps every UI slug to the English value of the table and back", () => {
    expect(ALERT_INDUSTRIES.map((i) => toDbIndustry(i.ui))).toEqual([
      "consulting",
      "ai",
      "data-science",
      "private-equity",
      "investment-banking",
      "big-law",
      "entrepreneurship",
    ]);
    for (const i of ALERT_INDUSTRIES) expect(toUiIndustry(i.db)).toBe(i.ui);
  });
  it("covers every industry of the catalogue, by its engine name", () => {
    expect(ALERT_INDUSTRIES.map((i) => i.db).sort()).toEqual(INDUSTRIES.map((i) => i.rust!).sort());
    for (const i of INDUSTRIES) expect(toDbIndustry(i.slug)).toBe(i.rust);
    expect(toDbIndustries(["emprendimiento", "entrepreneurship"])).toEqual(["entrepreneurship"]);
  });
  it("lets someone pick every industry (the DB limit is the number of industries)", () => {
    expect(LIMITS.industries).toBe(ALERT_INDUSTRIES.length);
  });
  it("accepts English values (Encaje profile), drops unknown and duplicates", () => {
    expect(toDbIndustries(["consultoria", "consulting", "retail", "big-law"])).toEqual([
      "consulting",
      "big-law",
    ]);
  });
});

const ok = { industries: ["consultoria"], roles: "", skills: "", locations: "", remote: "any" };

describe("validatePreferences", () => {
  it("accepts a minimal valid input", () => {
    expect(validatePreferences(ok)).toMatchObject({
      ok: true,
      value: { include_followed_companies: true },
    });
    expect(validatePreferences({ ...ok, include_followed_companies: false })).toMatchObject({
      ok: true,
      value: { include_followed_companies: false },
    });
  });
  it("needs an industry and a valid remote value", () => {
    expect(validatePreferences({ ...ok, industries: ["x"] }).ok).toBe(false);
    expect(validatePreferences({ ...ok, remote: "maybe" }).ok).toBe(false);
  });
  it("enforces the table limits", () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => `a${i}`).join(",");
    expect(validatePreferences({ ...ok, roles: many(11) }).ok).toBe(false);
    expect(validatePreferences({ ...ok, roles: many(10) }).ok).toBe(true);
    expect(validatePreferences({ ...ok, skills: many(21) }).ok).toBe(false);
    expect(validatePreferences({ ...ok, locations: many(11) }).ok).toBe(false);
    expect(validatePreferences({ ...ok, skills: "x".repeat(81) }).ok).toBe(false);
  });
});

describe("helpers", () => {
  it("splitList trims and de-duplicates", () => {
    expect(splitList("SQL, Python ,, SQL;\nExcel")).toEqual(["SQL", "Python", "Excel"]);
  });
  it("isToken only accepts UUIDs", () => {
    expect(isToken("123e4567-e89b-12d3-a456-426614174000")).toBe(true);
    expect(isToken("bogus")).toBe(false);
    expect(isToken(undefined)).toBe(false);
  });
});

describe("watchlist prefill", () => {
  const programmes: CalendarProgrammeRef[] = [
    {
      key: "Boston Consulting Group (BCG)::internship",
      firm: "Boston Consulting Group (BCG)",
      industry: "consultoria",
    },
    { key: "Bain & Company::internship", firm: "Bain & Company", industry: "consultoria" },
    { key: "Alantra::internship", firm: "Alantra", industry: "banca-de-inversion" },
    { key: "Alantra::graduate", firm: "Alantra", industry: "banca-de-inversion" },
    { key: "Cuatrecasas::internship", firm: "Cuatrecasas", industry: "big-law" },
  ];

  const emptyInitial: AlertFormValues = {
    industries: [],
    roles: "",
    skills: "",
    locations: "",
    remote: "any",
  };

  it("derives deduplicated industries and firm names while ignoring unknown keys", () => {
    const res = deriveWatchlistPrefill(
      [
        "Boston Consulting Group (BCG)::internship",
        "Bain & Company::internship",
        "Alantra::internship",
        "Alantra::graduate",
        "Unknown Firm::internship",
      ],
      programmes,
    );
    expect(res.industries).toEqual(["consultoria", "banca-de-inversion"]);
    expect(res.firms).toEqual(["Boston Consulting Group (BCG)", "Bain & Company", "Alantra"]);
  });

  it("falls back cleanly to initial values when neither profile nor watchlist has data", () => {
    const initial: AlertFormValues = {
      industries: ["big-law"],
      roles: "abogado",
      skills: "mercantil",
      locations: "Madrid",
      remote: "onsite",
    };
    const merged = mergeAlertPrefill({
      initial,
      profile: null,
      watchedKeys: [],
      programmes,
    });
    expect(merged).toEqual({ values: initial, source: "none", watchedFirms: [] });
  });

  it("prefills from watchlist alone without touching other initial fields", () => {
    const merged = mergeAlertPrefill({
      initial: emptyInitial,
      profile: null,
      watchedKeys: ["Boston Consulting Group (BCG)::internship", "Cuatrecasas::internship"],
      programmes,
    });
    expect(merged.source).toBe("watchlist");
    expect(merged.values.industries).toEqual(["consultoria", "big-law"]);
    expect(merged.values.roles).toBe("");
    expect(merged.watchedFirms).toEqual(["Boston Consulting Group (BCG)", "Cuatrecasas"]);
  });

  it("merges and deduplicates Encaje profile and watchlist industries", () => {
    const merged = mergeAlertPrefill({
      initial: emptyInitial,
      profile: {
        industries: ["consulting", "ai"],
        roles: ["analista"],
        skills: ["SQL", "Excel"],
        languages: ["es", "en"],
        education: [],
        locations: ["Madrid"],
        remote: "remote",
      },
      watchedKeys: ["Boston Consulting Group (BCG)::internship", "Alantra::internship"],
      programmes,
    });
    expect(merged.source).toBe("both");
    expect(merged.values).toEqual({
      industries: ["consultoria", "inteligencia-artificial", "banca-de-inversion"],
      roles: "analista",
      skills: "SQL, Excel",
      locations: "Madrid",
      remote: "remote",
    });
    expect(merged.watchedFirms).toEqual(["Boston Consulting Group (BCG)", "Alantra"]);
  });

  it("lets explicit URL initial values override local Encaje profile for roles, locations, and remote while merging industries", () => {
    const merged = mergeAlertPrefill({
      initial: {
        industries: ["consultoria"],
        roles: "analista",
        skills: "",
        locations: "Madrid",
        remote: "remote",
      },
      profile: {
        industries: ["consulting", "ai"],
        roles: ["becario"],
        skills: ["SQL", "Excel"],
        languages: ["es", "en"],
        education: [],
        locations: ["Barcelona"],
        remote: "onsite",
      },
      watchedKeys: ["Alantra::internship"],
      programmes,
    });
    expect(merged.source).toBe("both");
    expect(merged.values).toEqual({
      industries: ["consultoria", "inteligencia-artificial", "banca-de-inversion"],
      roles: "analista",
      skills: "SQL, Excel",
      locations: "Madrid",
      remote: "remote",
    });
  });

  it("prefills from saved onboarding sectors when no URL industry or browser data exists", () => {
    const merged = mergeAlertPrefill({
      initial: emptyInitial,
      accountIndustries: ["consultoria", "investment-banking", "unknown"],
      profile: null,
      watchedKeys: [],
      programmes,
    });
    expect(merged).toEqual({
      values: {
        ...emptyInitial,
        industries: ["consultoria", "banca-de-inversion"],
      },
      source: "account",
      watchedFirms: [],
    });
  });

  it("honors explicit URL initial industries over saved onboarding sectors", () => {
    const initialWithUrl: AlertFormValues = {
      ...emptyInitial,
      industries: ["big-law"],
    };
    const merged = mergeAlertPrefill({
      initial: initialWithUrl,
      accountIndustries: ["consultoria", "banca-de-inversion"],
      profile: null,
      watchedKeys: [],
      programmes,
    });
    expect(merged).toEqual({
      values: initialWithUrl,
      source: "none",
      watchedFirms: [],
    });
  });

  it("merges saved onboarding sectors with Encaje profile and calendar watchlist without duplicates", () => {
    const merged = mergeAlertPrefill({
      initial: emptyInitial,
      accountIndustries: ["consultoria", "big-law"],
      profile: {
        industries: ["consulting", "ai"],
        roles: ["analista"],
        skills: ["SQL"],
        languages: ["es"],
        education: [],
        locations: ["Madrid"],
        remote: "any",
      },
      watchedKeys: ["Alantra::internship"],
      programmes,
    });
    expect(merged.source).toBe("all");
    expect(merged.values.industries).toEqual([
      "consultoria",
      "big-law",
      "inteligencia-artificial",
      "banca-de-inversion",
    ]);
    expect(merged.watchedFirms).toEqual(["Alantra"]);
  });
});

describe("alert query sanitization", () => {
  it("parses, validates, formats, and serializes valid /ofertas search params", () => {
    const ctx = parseAlertSearchParams({
      origen: "ofertas",
      industria: "consulting",
      ciudad: "Malaga",
      remoto: "1",
      puesto: "  analista  ",
    });
    expect(ctx).toEqual({
      origin: "ofertas",
      industry: "consultoria",
      city: "Malaga",
      remote: true,
      role: "analista",
    });
    expect(hasOfferCriteria(ctx)).toBe(true);
    expect(alertCityLabel(ctx.city)).toBe("Málaga");
    expect(formatAlertCriteria(ctx)).toEqual(["Consultoría", "Málaga", "Solo remoto", "analista"]);
    expect(toAlertSearchParams(ctx).toString()).toBe(
      "origen=ofertas&industria=consultoria&ciudad=Malaga&remoto=1&puesto=analista",
    );
  });

  it("falls back safely to empty values on malformed or oversized params", () => {
    const ctx = parseAlertSearchParams({
      origen: "unknown",
      industria: "invalid-sector",
      ciudad: "Atlantis",
      remoto: "yes",
      puesto: "x".repeat(LIMITS.item + 1),
    });
    expect(ctx).toEqual({
      origin: null,
      industry: null,
      city: null,
      remote: false,
      role: null,
    });
    expect(hasOfferCriteria(ctx)).toBe(false);
    expect(toAlertSearchParams(ctx).toString()).toBe("");
  });

  it("drops puesto values with control chars or more than LIMITS.roles comma-separated items", () => {
    expect(parseAlertSearchParams({ puesto: "analista\n\x00" }).role).toBeNull();
    const tooMany = Array.from({ length: LIMITS.roles + 1 }, (_, i) => `r${i}`).join(",");
    expect(parseAlertSearchParams({ puesto: tooMany }).role).toBeNull();
  });

  it("parses Step 1 FormData hidden fields identically", () => {
    const fd = new FormData();
    fd.set("origen", "ofertas");
    fd.set("industria", "inteligencia-artificial");
    fd.set("ciudad", "Madrid");
    fd.set("remoto", "1");
    fd.set("puesto", "Junior");
    const ctx = parseAlertFormData(fd);
    expect(ctx).toEqual({
      origin: "ofertas",
      industry: "inteligencia-artificial",
      city: "Madrid",
      remote: true,
      role: "Junior",
    });
  });
});
