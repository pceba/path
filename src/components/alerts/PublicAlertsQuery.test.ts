import { describe, expect, it } from "vitest";
import { buildAccountAlertsHref } from "./PublicAlertsQuery";

describe("buildAccountAlertsHref", () => {
  it("returns /cuenta/alertas when no valid parameters are present", () => {
    expect(buildAccountAlertsHref({})).toBe("/cuenta/alertas");
    expect(buildAccountAlertsHref({ origen: null, industria: null })).toBe("/cuenta/alertas");
    expect(buildAccountAlertsHref({ origen: "otro", industria: "desconocida" })).toBe(
      "/cuenta/alertas",
    );
  });

  it("appends origen=calendario when present", () => {
    expect(buildAccountAlertsHref({ origen: "calendario" })).toBe(
      "/cuenta/alertas?origen=calendario",
    );
  });

  it("validates and normalizes industria using toUiIndustry", () => {
    expect(buildAccountAlertsHref({ industria: "consultoria" })).toBe(
      "/cuenta/alertas?industria=consultoria",
    );
    expect(buildAccountAlertsHref({ industria: "consulting" })).toBe(
      "/cuenta/alertas?industria=consultoria",
    );
    expect(buildAccountAlertsHref({ industria: "invalid-slug" })).toBe("/cuenta/alertas");
  });

  it("preserves both origen and valid industria together", () => {
    expect(buildAccountAlertsHref({ origen: "calendario", industria: "consultoria" })).toBe(
      "/cuenta/alertas?origen=calendario&industria=consultoria",
    );
  });
});
