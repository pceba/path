import { describe, expect, it } from "vitest";
import { parseList, resolveInitialIndustries, sanitizeProfile } from "./profile-store";

describe("parseList", () => {
  it("splits, trims and de-duplicates", () => {
    expect(parseList("SQL, Python ,, SQL;\nPower BI")).toEqual(["SQL", "Python", "Power BI"]);
  });
});

describe("resolveInitialIndustries", () => {
  it("prioritizes an explicit URL industry over saved onboarding sectors", () => {
    expect(resolveInitialIndustries("consulting", ["ai", "investment-banking"])).toEqual([
      "consulting",
    ]);
  });

  it("uses deduplicated saved onboarding sectors when URL industry is absent", () => {
    expect(
      resolveInitialIndustries(undefined, ["consulting", "investment-banking", "consulting"]),
    ).toEqual(["consulting", "investment-banking"]);
  });

  it("returns an empty array when neither URL nor saved sectors are present", () => {
    expect(resolveInitialIndustries(undefined, [])).toEqual([]);
    expect(resolveInitialIndustries(undefined)).toEqual([]);
  });
});

describe("sanitizeProfile", () => {
  it("keeps valid fields and drops unknown industries", () => {
    const profile = sanitizeProfile({
      industries: ["consulting", "other", 3],
      skills: ["SQL"],
      remote: "onsite",
      salary: 1,
    });
    expect(profile.industries).toEqual([]); // a list with a non-string entry is rejected whole
    expect(profile.skills).toEqual(["SQL"]);
    expect(profile.remote).toBe("onsite");
  });

  it("filters industries that are no longer in the six", () => {
    expect(sanitizeProfile({ industries: ["ai", "retail"] }).industries).toEqual(["ai"]);
  });

  it("returns an empty profile for garbage", () => {
    expect(sanitizeProfile(null).skills).toEqual([]);
    expect(sanitizeProfile("x").remote).toBe("any");
  });
});
