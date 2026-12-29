import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getIndustry, INDUSTRIES } from "../../../content/catalog";
import { loadLogos } from "@/components/marketing/logos";
import { loadProgrammes } from "@/lib/calendar/programmes";
import {
  COMPANIES,
  COMPANY_KINDS,
  COMPANY_REFS,
  companyByLogo,
  companyByName,
  companyLogo,
  similarCompanies,
  type Company,
} from "./data";
import { companyKey, initials } from "./match";
import { COMPANY_NAMES } from "./names";

const cited = (c: Company) => [
  ...c.bio,
  ...(c.spain ?? []),
  ...(c.entry ?? []),
  ...c.tips.flatMap((t) => (typeof t === "string" ? [] : [t])),
  ...[c.founded, c.hq, c.size].flatMap((f) => (f ? [f] : [])),
];

describe("company profiles", () => {
  it("has one profile per slug and a home in the catalogue", () => {
    expect(COMPANIES.length).toBeGreaterThanOrEqual(45);
    expect(new Set(COMPANIES.map((c) => c.slug)).size).toBe(COMPANIES.length);
    for (const c of COMPANIES) {
      expect(c.slug).toMatch(/^[a-z0-9-]+$/);
      expect(COMPANY_KINDS).toContain(c.kind);
      for (const i of c.industries) expect(getIndustry(i), `${c.slug}: ${i}`).toBeDefined();
    }
    for (const i of INDUSTRIES) {
      expect(
        COMPANIES.some((c) => c.industries[0] === i.slug),
        i.slug,
      ).toBe(true);
    }
  });

  it("keeps the palette's short list in step with the profiles", () => {
    expect(COMPANY_NAMES.map(([slug, name, kind]) => [slug, name, kind])).toEqual(
      COMPANIES.map((c) => [c.slug, c.name, c.kind]),
    );
  });

  it("cites a listed source for every fact, and uses every source", () => {
    for (const c of COMPANIES) {
      const used = new Set<number>();
      for (const fact of cited(c)) {
        expect(fact.cite.length, `${c.slug}: ${fact.text}`).toBeGreaterThan(0);
        for (const n of fact.cite) {
          expect(c.sources[n - 1], `${c.slug}: [${n}]`).toBeDefined();
          used.add(n);
        }
      }
      for (const s of c.sources) {
        expect(s.url, c.slug).toMatch(/^https:\/\//);
        expect(s.accessed, c.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
      expect(
        [...used].sort((a, b) => a - b),
        `${c.slug}: sources nobody cites`,
      ).toEqual(c.sources.map((_, i) => i + 1));
      expect(c.bio.length).toBeGreaterThan(0);
      expect(c.tips.length, c.slug).toBeGreaterThanOrEqual(2);
      for (const url of [c.web, c.careers]) if (url) expect(url).toMatch(/^https:\/\//);
    }
  });

  it("ships a self-contained SVG for every logo it names", () => {
    for (const c of COMPANIES) {
      const logo = companyLogo(c);
      if (!logo) continue;
      const file = path.join(process.cwd(), "public", logo);
      expect(existsSync(file), logo).toBe(true);
      expect(readFileSync(file, "utf8"), logo).not.toMatch(/<script|\son[a-z]+=|foreignObject/i);
    }
  });

  it("covers every logo on the wall and every firm in the calendar", () => {
    for (const l of loadLogos()) expect(companyByLogo(l.id), l.id).toBeDefined();
    for (const p of loadProgrammes().programmes) {
      expect(companyByName(p.firm), p.firm).toBeDefined();
    }
  });

  it("matches names written in other ways, and nothing else", () => {
    expect(companyByName("Deloitte España")?.slug).toBe("deloitte");
    expect(companyByName("ZALANDO SE")?.slug).toBe("zalando");
    expect(companyByName("Boston Consulting Group (BCG)")?.slug).toBe("bcg");
    expect(companyByName("Uria Menendez")?.slug).toBe("uria-menendez");
    expect(companyByName("Apollo Hospitals")).toBeUndefined();
    expect(companyByName("Kearney")).toBeUndefined();
    expect(companyByName("")).toBeUndefined();
  });

  it("gives no two firms the same name", () => {
    const keys = COMPANY_REFS.flatMap((r) => r.keys);
    expect(new Set(keys).size).toBe(keys.length);
    expect(companyKey("Gómez-Acebo & Pombo")).toBe("gomez acebo and pombo");
    expect(initials("Nazca Capital")).toBe("NC");
    expect(initials("Garrigues")).toBe("GA");
  });

  it("suggests other firms, closest kind first", () => {
    const bcg = COMPANIES.find((c) => c.slug === "bcg")!;
    const similar = similarCompanies(bcg);
    expect(similar).toHaveLength(4);
    expect(similar.map((c) => c.slug)).not.toContain("bcg");
    expect(similar[0]!.kind).toBe(bcg.kind);
  });
});
