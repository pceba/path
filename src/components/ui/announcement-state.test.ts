import { describe, expect, it } from "vitest";
import {
  EARLY_SCRIPT,
  isAnnouncementSelfRoute,
  isDismissed,
  normalizePathname,
  withDismissed,
} from "./announcement-state";

describe("announcement state", () => {
  it("is not dismissed for empty, corrupt or foreign values", () => {
    for (const raw of [
      null,
      undefined,
      "",
      "nope",
      "{}",
      '{"dismissed":"tracker"}',
      "[]",
      "null",
    ]) {
      expect(isDismissed(raw, "tracker")).toBe(false);
    }
  });
  it("is dismissed only for the id that was stored", () => {
    const raw = withDismissed(null, "tracker");
    expect(isDismissed(raw, "tracker")).toBe(true);
    expect(isDismissed(raw, "otro")).toBe(false);
  });
  it("keeps earlier dismissals, without duplicates, and survives corrupt input", () => {
    const two = withDismissed(withDismissed(null, "a"), "b");
    expect(isDismissed(two, "a") && isDismissed(two, "b")).toBe(true);
    expect(withDismissed(two, "a")).toBe(two);
    expect(isDismissed(withDismissed("{{", "a"), "a")).toBe(true);
  });
  it("the early script reads the same key and id", () => {
    expect(EARLY_SCRIPT).toContain("path.announcement.v1");
    expect(EARLY_SCRIPT).toContain('"tracker"');
  });
  it("normalizes pathnames by stripping trailing slashes while preserving root", () => {
    expect(normalizePathname("/")).toBe("/");
    expect(normalizePathname("///")).toBe("/");
    expect(normalizePathname("/candidaturas")).toBe("/candidaturas");
    expect(normalizePathname("/candidaturas/")).toBe("/candidaturas");
    expect(normalizePathname("/candidaturas///")).toBe("/candidaturas");
    expect(normalizePathname(null)).toBe("");
    expect(normalizePathname(undefined)).toBe("");
  });
  it("detects self-route matches for exact, trailing-slash, and nested paths only", () => {
    expect(isAnnouncementSelfRoute("/candidaturas", "/candidaturas")).toBe(true);
    expect(isAnnouncementSelfRoute("/candidaturas/", "/candidaturas")).toBe(true);
    expect(isAnnouncementSelfRoute("/candidaturas/nueva", "/candidaturas")).toBe(true);
    expect(isAnnouncementSelfRoute("/candidaturas-extra", "/candidaturas")).toBe(false);
    expect(isAnnouncementSelfRoute("/", "/candidaturas")).toBe(false);
    expect(isAnnouncementSelfRoute("/industrias", "/candidaturas")).toBe(false);
    expect(isAnnouncementSelfRoute(null, "/candidaturas")).toBe(false);
  });
});
