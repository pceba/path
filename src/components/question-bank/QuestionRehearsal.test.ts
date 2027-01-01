import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { QuestionRehearsal } from "./QuestionRehearsal";

const SOURCE = readFileSync(
  join(process.cwd(), "src", "components", "question-bank", "QuestionRehearsal.tsx"),
  "utf8",
);

const INTERACTIVE_SOURCE = readFileSync(
  join(process.cwd(), "src", "components", "question-bank", "QuestionBankInteractive.tsx"),
  "utf8",
);

describe("QuestionRehearsal client bundle boundary", () => {
  it("does not import question-bank data or AI practice prompt modules", () => {
    expect(SOURCE).not.toMatch(/from\s+["']@\/lib\/question-bank\/questions["']/);
    expect(SOURCE).not.toMatch(/from\s+["']@\/lib\/practice\/modes["']/);
    expect(SOURCE).not.toMatch(/from\s+["']@\/lib\/practice\/demo["']/);
  });

  it("keeps QuestionBankInteractive free of question-bank data and AI practice prompt modules", () => {
    expect(INTERACTIVE_SOURCE).not.toMatch(/from\s+["']@\/lib\/question-bank\/questions["']/);
    expect(INTERACTIVE_SOURCE).not.toMatch(/from\s+["']@\/lib\/practice\/modes["']/);
    expect(INTERACTIVE_SOURCE).not.toMatch(/from\s+["']@\/lib\/practice\/demo["']/);
  });
});

describe("QuestionRehearsal button accessibility", () => {
  const rubric = [{ id: "estructura", label: "Estructura" }];

  it("appends sr-only topic context to rehearsal and bookmark buttons and sets aria-pressed", () => {
    const html = renderToStaticMarkup(
      createElement(QuestionRehearsal, {
        questionId: "caso-panaderias",
        topic: "Rentabilidad en una cadena de panaderías",
        rubric,
      }),
    );

    expect(html).toContain(
      'Ensayar sin IA (2 min)<span class="sr-only"> esta pregunta: Rentabilidad en una cadena de panaderías</span>',
    );
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain(
      'Guardar<span class="sr-only"> esta pregunta: Rentabilidad en una cadena de panaderías</span>',
    );
  });

  it("omits the trailing colon when topic is empty or whitespace-only", () => {
    const html = renderToStaticMarkup(
      createElement(QuestionRehearsal, {
        questionId: "caso-vacio",
        topic: "   ",
        rubric,
      }),
    );

    expect(html).toContain('Ensayar sin IA (2 min)<span class="sr-only"> esta pregunta</span>');
    expect(html).toContain('Guardar<span class="sr-only"> esta pregunta</span>');
    expect(html).not.toContain("esta pregunta:");
  });
});
