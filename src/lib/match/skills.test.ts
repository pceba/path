import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getIndustry, getPage, getPrepGuide, resourcesFor } from "../../../content/catalog";
import { parseFlowYaml } from "./flow-yaml";
import { SKILLS } from "./skills";
import { buildSkillsData } from "./skills-build";

const ROOT = path.resolve(__dirname, "../../..");
const read = (p: string) => readFileSync(path.join(ROOT, p), "utf8");
const built = buildSkillsData(read("config/skills.yaml"), read("config/lexicon.yaml"));

// Regenerate the frozen data after editing config/skills.yaml:
//   UPDATE_SKILLS=1 npx vitest run src/lib/match/skills.test.ts
//   npx prettier --write src/lib/match/skills-data.ts
if (process.env["UPDATE_SKILLS"]) {
  writeFileSync(
    path.join(ROOT, "src/lib/match/skills-data.ts"),
    "// Generated from config/skills.yaml and config/lexicon.yaml by skills.test.ts. Do not edit.\n" +
      `export const SKILLS_DATA = ${JSON.stringify(built, null, 2)};\n`,
  );
}

describe("flow yaml", () => {
  it("reads sections, quoted commas and lists", () => {
    const out = parseFlowYaml(
      '# c\nskills:\n  - { name: "A, B", aliases: [x, "y z"], exact: true }\n\nother:\n  - { k: v }\n',
    );
    expect(out["skills"]).toEqual([{ name: "A, B", aliases: ["x", "y z"], exact: "true" }]);
    expect(out["other"]).toEqual([{ k: "v" }]);
  });

  it("throws on lines it does not understand", () => {
    expect(() => parseFlowYaml("skills:\n  name: SQL\n")).toThrow(/Unsupported/);
    expect(() => parseFlowYaml("skills:\n  - { name SQL }\n")).toThrow(/key: value/);
  });

  it("reads the whole lexicon", () => {
    const lexicon = parseFlowYaml(read("config/lexicon.yaml"));
    expect(lexicon["skills"]?.length).toBeGreaterThan(60);
    expect(lexicon["languages"]?.length).toBeGreaterThan(5);
  });
});

describe("config/skills.yaml", () => {
  it("is in sync with the frozen skills-data.ts (UPDATE_SKILLS=1 regenerates it)", () => {
    expect(SKILLS).toEqual(built);
  });

  it("gives every industry 3 to 6 skills, each with a known source and a resolvable link", () => {
    const ids = new Set(SKILLS.sources.map((s) => s.id));
    for (const [industry, data] of Object.entries(SKILLS.industries)) {
      expect(data.expected.length, industry).toBeGreaterThanOrEqual(3);
      expect(data.expected.length, industry).toBeLessThanOrEqual(6);
      expect(new Set(data.expected.map((e) => e.name)).size, industry).toBe(data.expected.length);
      for (const e of data.expected) {
        expect(ids.has(e.source), `${industry}/${e.name} source`).toBe(true);
        expect(e.why.length, `${industry}/${e.name} why`).toBeGreaterThan(10);
        const l = e.link;
        if (l.kind === "prep") expect(getPrepGuide(l.slug), `${e.name} prep`).toBeDefined();
        if (l.kind === "resources") {
          expect(resourcesFor({ industry: l.industry }).length, `${e.name}`).toBeGreaterThan(0);
        }
        if (l.kind === "page") {
          const guide = getIndustry(l.industry);
          expect(guide?.status, `${e.name} page`).toBe("live");
          expect(guide && getPage(guide, l.page), `${e.name} page`).toBeDefined();
        }
      }
    }
  });

  it("points every source with an href at a real guide page", () => {
    for (const s of SKILLS.sources) {
      if (!s.href) continue;
      const [, , industry, page] = s.href.split("/");
      const guide = industry ? getIndustry(industry) : undefined;
      expect(guide && page && getPage(guide, page), s.href).toBeTruthy();
    }
  });

  it("marks an industry provisional exactly when its guide is not published", () => {
    const status: Record<string, string> = {};
    for (const slug of [
      "consultoria",
      "inteligencia-artificial",
      "data-science",
      "private-equity",
      "banca-de-inversion",
      "big-law",
      "emprendimiento",
    ]) {
      const guide = getIndustry(slug);
      if (guide?.rust) status[guide.rust] = guide.status;
    }
    for (const [industry, data] of Object.entries(SKILLS.industries)) {
      expect(data.status === "reviewed", industry).toBe(status[industry] === "live");
    }
  });

  it("never claims a requirement", () => {
    const all = [
      ...SKILLS.sources.map((s) => s.label),
      ...Object.values(SKILLS.industries).flatMap((d) => d.expected.map((e) => e.why)),
    ].join(" ");
    expect(all).not.toMatch(/te falta|imprescindible|obligatori/i);
  });
});
