import { afterEach, describe, expect, it, vi } from "vitest";
import { isSponsorshipsEnabled } from "./flags";

describe("isSponsorshipsEnabled", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("defaults to false when the flag is unset", () => {
    expect(isSponsorshipsEnabled({})).toBe(false);
    expect(isSponsorshipsEnabled({ NEXT_PUBLIC_SPONSORSHIPS_ENABLED: undefined })).toBe(false);
  });

  it('returns true only for the exact string "true"', () => {
    expect(isSponsorshipsEnabled({ NEXT_PUBLIC_SPONSORSHIPS_ENABLED: "true" })).toBe(true);
  });

  it("returns false for truthy-looking or falsy non-matching values", () => {
    for (const value of ["false", "1", "0", "TRUE", "True", "yes", "", " true "]) {
      expect(isSponsorshipsEnabled({ NEXT_PUBLIC_SPONSORSHIPS_ENABLED: value })).toBe(false);
    }
  });

  it("reads process.env when called without an explicit env object", () => {
    vi.stubEnv("NEXT_PUBLIC_SPONSORSHIPS_ENABLED", "");
    expect(isSponsorshipsEnabled()).toBe(false);

    vi.stubEnv("NEXT_PUBLIC_SPONSORSHIPS_ENABLED", "true");
    expect(isSponsorshipsEnabled()).toBe(true);

    vi.stubEnv("NEXT_PUBLIC_SPONSORSHIPS_ENABLED", "1");
    expect(isSponsorshipsEnabled()).toBe(false);
  });
});
