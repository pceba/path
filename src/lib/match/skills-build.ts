/**
 * Pure build step: `config/skills.yaml` + `config/lexicon.yaml` -> the `SkillsData` object that
 * `skills-data.ts` freezes. Only the test imports this (the browser gets the generated file), so
 * the YAML parser never ships.
 */
import type { Industry } from "@/lib/generated/Industry";
import { parseFlowYaml, type FlowRow } from "./flow-yaml";
import type { ExpectedLink, ExpectedSkill, SkillsData } from "./skills";

const INDUSTRY_IDS: Industry[] = [
  "consulting",
  "ai",
  "data-science",
  "private-equity",
  "investment-banking",
  "big-law",
  "entrepreneurship",
];

const text = (row: FlowRow, key: string): string => {
  const v = row[key];
  if (typeof v !== "string" || !v) throw new Error(`Missing "${key}" in ${JSON.stringify(row)}`);
  return v;
};

const list = (row: FlowRow, key: string): string[] => {
  const v = row[key];
  return Array.isArray(v) ? v : [];
};

function parseLink(raw: string): ExpectedLink {
  const at = raw.indexOf(":");
  const kind = at < 0 ? raw : raw.slice(0, at);
  const rest = at < 0 ? "" : raw.slice(at + 1);
  if (kind === "prep" && rest) return { kind: "prep", slug: rest };
  if (kind === "resources" && rest) return { kind: "resources", industry: rest };
  if (kind === "page") {
    const [industry, page] = rest.split("/");
    if (industry && page) return { kind: "page", industry, page };
  }
  throw new Error(
    `Bad link "${raw}" (use prep:<slug>, page:<industry>/<page> or resources:<industry>)`,
  );
}

export function buildSkillsData(skillsYaml: string, lexiconYaml: string): SkillsData {
  const skills = parseFlowYaml(skillsYaml);
  const lexicon = parseFlowYaml(lexiconYaml);

  const terms = (section: "skills" | "languages", name: string) => {
    const found = lexicon[section]?.find((row) => row["name"] === name);
    if (!found) throw new Error(`"${name}" is not in config/lexicon.yaml (${section})`);
    return [name, ...list(found, "aliases")];
  };

  const industries = {} as SkillsData["industries"];
  for (const row of skills["industries"] ?? []) {
    const id = text(row, "industry") as Industry;
    if (!INDUSTRY_IDS.includes(id)) throw new Error(`Unknown industry "${id}"`);
    const status = text(row, "status");
    if (status !== "reviewed" && status !== "provisional") {
      throw new Error(`Bad status "${status}"`);
    }
    industries[id] = { status, reviewed: text(row, "reviewed"), expected: [] };
  }
  for (const id of INDUSTRY_IDS) {
    if (!industries[id]) throw new Error(`Industry "${id}" is missing from skills.yaml`);
  }

  for (const row of skills["expected"] ?? []) {
    const target = industries[text(row, "industry") as Industry];
    if (!target) throw new Error(`Unknown industry in ${JSON.stringify(row)}`);
    const kind = row["language"] ? "language" : "skill";
    const name = text(row, kind);
    const item: ExpectedSkill = {
      name,
      kind,
      why: text(row, "why"),
      source: text(row, "source"),
      link: parseLink(text(row, "link")),
      terms: terms(kind === "language" ? "languages" : "skills", name),
    };
    target.expected.push(item);
  }

  const sources = (skills["sources"] ?? []).map((row) => {
    const href = row["href"];
    return {
      id: text(row, "id"),
      label: text(row, "label"),
      ...(typeof href === "string" ? { href } : {}),
    };
  });
  return { sources, industries };
}
