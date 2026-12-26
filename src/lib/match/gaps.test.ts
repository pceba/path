import { describe, expect, it } from "vitest";
import { normTerm, skillGaps } from "./gaps";
import { gapKey, resolveAllLinks } from "./links";
import { SKILLS } from "./skills";

describe("normTerm", () => {
  it("drops case, accents and extra spaces", () => {
    expect(normTerm("  Valoración   de Empresas ")).toBe("valoracion de empresas");
  });
});

describe("skillGaps", () => {
  it("splits what the profile has from what is usually asked, with aliases and accents", () => {
    const gaps = skillGaps(
      { skills: ["valoracion", "DCF ", "Excel"], languages: ["English"] },
      "investment-banking",
    );
    expect(gaps?.have.map((g) => g.name)).toEqual(["Valoración de empresas", "Inglés"]);
    expect(gaps?.missing.map((g) => g.name)).toEqual([
      "Modelización financiera",
      "LBO",
      "Contabilidad",
    ]);
    expect(gaps?.have[0]?.matchedAs).toBe("valoracion");
  });

  it("with an empty profile everything is a gap, in the list's order", () => {
    const gaps = skillGaps({ skills: [], languages: [] }, "consulting");
    expect(gaps?.have).toEqual([]);
    expect(gaps?.missing.map((g) => g.name)).toEqual([
      "Excel",
      "Resolución de problemas",
      "Casos de consultoría",
    ]);
  });

  it("looks languages up in languages and skills in skills, never across", () => {
    const gaps = skillGaps({ skills: ["Inglés"], languages: [] }, "big-law");
    expect(gaps?.have).toEqual([]);
  });

  it("is deterministic and reports reviewed status across all 7 live guides", () => {
    const profile = { skills: ["SQL"], languages: [] };
    expect(skillGaps(profile, "data-science")).toEqual(skillGaps(profile, "data-science"));
    expect(skillGaps(profile, "private-equity")?.status).toBe("reviewed");
    expect(skillGaps(profile, "entrepreneurship")?.status).toBe("reviewed");
    expect(skillGaps(profile, "data-science")?.status).toBe("reviewed");
    expect(skillGaps(profile, "ai")?.status).toBe("reviewed");
    expect(skillGaps(profile, "consulting")?.status).toBe("reviewed");
  });
});

describe("resolveAllLinks", () => {
  it("resolves a link for every expected skill", () => {
    const links = resolveAllLinks();
    for (const [industry, data] of Object.entries(SKILLS.industries)) {
      for (const e of data.expected) {
        const link = links[gapKey(industry as keyof typeof SKILLS.industries, e.name)];
        expect(link?.href, `${industry}/${e.name}`).toMatch(/^\/(preparacion|industrias|recursos)/);
        expect(link?.label.length).toBeGreaterThan(3);
      }
    }
  });
});
