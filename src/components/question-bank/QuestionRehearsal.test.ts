import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SOURCE = readFileSync(
  join(process.cwd(), "src", "components", "question-bank", "QuestionRehearsal.tsx"),
  "utf8",
);

describe("QuestionRehearsal client bundle boundary", () => {
  it("does not import question-bank data or AI practice prompt modules", () => {
    expect(SOURCE).not.toMatch(/from\s+["']@\/lib\/question-bank\/questions["']/);
    expect(SOURCE).not.toMatch(/from\s+["']@\/lib\/practice\/modes["']/);
    expect(SOURCE).not.toMatch(/from\s+["']@\/lib\/practice\/demo["']/);
  });
});
