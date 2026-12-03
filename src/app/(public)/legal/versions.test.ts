import { describe, expect, it } from "vitest";
import {
  BACKUP_RETENTION_DAYS,
  CONTACT_EMAIL,
  CONTROLLER_ADDRESS,
  CONTROLLER_ID,
  CONTROLLER_NAME,
  hasUnresolvedPlaceholders,
  isPlaceholder,
} from "../../../../content/legal/controller";
import { LEGAL_DATES, LEGAL_VERSIONS, OTHER_LEGAL_VERSIONS } from "./versions";

describe("legal versions", () => {
  it("are non-empty ISO-date strings", () => {
    for (const v of [...Object.values(LEGAL_VERSIONS), ...Object.values(OTHER_LEGAL_VERSIONS)]) {
      expect(v).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("have a human date for every document", () => {
    expect(Object.keys(LEGAL_DATES).sort()).toEqual(
      [...Object.keys(LEGAL_VERSIONS), ...Object.keys(OTHER_LEGAL_VERSIONS)].sort(),
    );
  });

  it("include accessibility and sponsorship informational documents", () => {
    expect(OTHER_LEGAL_VERSIONS.accessibility).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(OTHER_LEGAL_VERSIONS.sponsorship).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(LEGAL_DATES.accessibility).toBeTruthy();
    expect(LEGAL_DATES.sponsorship).toBeTruthy();
  });
});

describe("legal controller constants", () => {
  it("export non-empty controller constants and 30-day backup retention", () => {
    for (const value of [CONTROLLER_NAME, CONTROLLER_ID, CONTROLLER_ADDRESS, CONTACT_EMAIL]) {
      expect(value.length).toBeGreaterThan(0);
    }
    expect(BACKUP_RETENTION_DAYS).toBe("30");
  });

  it("detect placeholders accurately", () => {
    expect(isPlaceholder("{{CONTROLLER_NAME}}")).toBe(true);
    expect(isPlaceholder("contacto@example.com")).toBe(false);
    expect(typeof hasUnresolvedPlaceholders()).toBe("boolean");
  });
});
