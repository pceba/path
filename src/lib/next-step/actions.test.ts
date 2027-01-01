import { describe, expect, it } from "vitest";
import { ROUTES } from "@/components/ui/site-data";
import { MAX_ACTIONS, NEXT_STEP_ACTIONS, normalizeNextActions } from "./actions";

const NOINDEX_STUB_ROUTES: readonly string[] = [
  ROUTES.peerPractice,
  ROUTES.universities,
  ROUTES.communityQuestions,
];

describe("NEXT_STEP_ACTIONS", () => {
  it("defines well-formed Spanish UI copy without em-dashes or middle dots", () => {
    for (const [key, action] of Object.entries(NEXT_STEP_ACTIONS)) {
      expect(action.href.startsWith("/"), `${key} href`).toBe(true);
      expect(action.label.length, `${key} label`).toBeGreaterThan(0);
      expect(action.text.length, `${key} text`).toBeGreaterThan(0);
      // Identity v8: no em dashes or middle dots in UI text.
      expect(action.label + action.text, key).not.toMatch(/[—·]/);
    }
  });

  it("never targets noindex under-construction stub routes", () => {
    for (const [key, action] of Object.entries(NEXT_STEP_ACTIONS)) {
      const pathname = action.href.split(/[?#]/)[0] ?? "";
      for (const stub of NOINDEX_STUB_ROUTES) {
        expect(pathname, `${key} must not target ${stub}`).not.toBe(stub);
        expect(pathname.startsWith(`${stub}/`), `${key} must not target ${stub}/*`).toBe(false);
      }
    }
  });
});

describe("normalizeNextActions", () => {
  it("deduplicates by href preserving first occurrence and caps at MAX_ACTIONS", () => {
    const duplicate = {
      href: NEXT_STEP_ACTIONS.fit.href,
      label: "Duplicado",
      text: "No debe aparecer.",
    };
    const result = normalizeNextActions([
      NEXT_STEP_ACTIONS.fit,
      duplicate,
      NEXT_STEP_ACTIONS.offers,
      NEXT_STEP_ACTIONS.alerts,
    ]);
    expect(result).toHaveLength(MAX_ACTIONS);
    expect(result).toEqual([NEXT_STEP_ACTIONS.fit, NEXT_STEP_ACTIONS.offers]);
  });

  it("returns an empty array when given no actions", () => {
    expect(normalizeNextActions([])).toEqual([]);
  });
});
