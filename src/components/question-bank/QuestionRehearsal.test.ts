import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const readSource = (...segments: string[]) =>
  readFileSync(join(process.cwd(), ...segments), "utf8");

const CLIENT_BOUNDARY_FILES: readonly { name: string; source: string }[] = [
  {
    name: "QuestionRehearsal.tsx",
    source: readSource("src", "components", "question-bank", "QuestionRehearsal.tsx"),
  },
  {
    name: "QuestionBankInteractive.tsx",
    source: readSource("src", "components", "question-bank", "QuestionBankInteractive.tsx"),
  },
  {
    name: "QuestionBank.tsx",
    source: readSource("src", "components", "question-bank", "QuestionBank.tsx"),
  },
  {
    name: "QuestionBankClient.tsx",
    source: readSource("src", "components", "question-bank", "QuestionBankClient.tsx"),
  },
  {
    name: "QuestionBlock.tsx",
    source: readSource("src", "components", "question-bank", "QuestionBlock.tsx"),
  },
  {
    name: "PracticeAppFromParams.tsx",
    source: readSource("src", "components", "practice", "PracticeAppFromParams.tsx"),
  },
];

const FORBIDDEN_IMPORTS: readonly { label: string; pattern: RegExp }[] = [
  { label: "@/lib/question-bank/questions", pattern: /@\/lib\/question-bank\/questions["']/ },
  { label: "@/lib/practice/modes", pattern: /@\/lib\/practice\/modes["']/ },
  { label: "@/lib/practice/demo", pattern: /@\/lib\/practice\/demo["']/ },
  { label: "content/catalog", pattern: /content\/catalog["']/ },
];

describe("Question bank client bundle boundaries", () => {
  for (const { name, source } of CLIENT_BOUNDARY_FILES) {
    it(`keeps ${name} free of server question-bank, AI practice prompt/demo, and full catalog modules`, () => {
      for (const { label, pattern } of FORBIDDEN_IMPORTS) {
        expect(source, `${name} must not import ${label}`).not.toMatch(pattern);
      }
    });
  }
});
