import { describe, expect, it } from "vitest";
import { INDUSTRY_ORDER, QUESTIONS, type QuizIndustry } from "./questions";
import { decodeAnswers, encodeAnswers, rank, reasons } from "./score";

/** Every combination of answers (4*3*... a few thousand), so "can win" is checked, not assumed. */
function* allAnswers(): Generator<number[]> {
  const cur: number[] = [];
  function* walk(q: number): Generator<number[]> {
    if (q === QUESTIONS.length) {
      yield [...cur];
      return;
    }
    for (let i = 0; i < QUESTIONS[q]!.options.length; i++) {
      cur[q] = i;
      yield* walk(q + 1);
    }
  }
  yield* walk(0);
}

describe("quiz data", () => {
  it("has 8 questions with 3-4 options and only known industries", () => {
    expect(QUESTIONS).toHaveLength(8);
    for (const q of QUESTIONS) {
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(q.options.length).toBeLessThanOrEqual(4);
      for (const o of q.options)
        for (const slug of Object.keys(o.weights)) expect(INDUSTRY_ORDER).toContain(slug);
    }
  });
});

describe("rank", () => {
  it("lets every industry win outright for some answers", () => {
    const winners = new Set<QuizIndustry>();
    for (const a of allAnswers()) {
      const [first, second] = rank(a);
      if (first!.score > second!.score) winners.add(first!.slug);
    }
    expect([...winners].sort()).toEqual([...INDUSTRY_ORDER].sort());
  });

  it("is stable: same answers, same order; ties follow the fixed industry order", () => {
    const none = Array(QUESTIONS.length).fill(null);
    expect(rank(none).map((r) => r.slug)).toEqual([...INDUSTRY_ORDER]);
    const a = [0, 1, 2, 0, 1, 2, 0, 1];
    expect(rank(a)).toEqual(rank([...a]));
  });

  it("returns every quiz industry, sorted by score, with percents in 0-100", () => {
    const r = rank([0, 3, 0, 0, 0, 0, 0, 2]);
    expect(r).toHaveLength(INDUSTRY_ORDER.length);
    for (let i = 1; i < r.length; i++) expect(r[i - 1]!.score).toBeGreaterThanOrEqual(r[i]!.score);
    for (const x of r) expect(x.percent >= 0 && x.percent <= 100).toBe(true);
  });
});

/** Option indices per question: horas, trabajo, especializacion, clientes, numeros, estructura, ritmo, lugar. */
describe("rank by profile", () => {
  const first = (a: number[]) => rank(a)[0]!;

  it("puts emprendimiento first for founder-leaning answers, with a clear margin", () => {
    // Long weeks if I learn, selling, do a bit of everything, talk to users, own thing, test fast.
    const founder = [0, 1, 3, 3, 2, 3, 3, 0];
    const [top, second] = rank(founder);
    expect(top!.slug).toBe("emprendimiento");
    expect(top!.score).toBeGreaterThan(second!.score);
    expect(reasons(founder, "emprendimiento").length).toBeGreaterThan(0);
  });

  it("keeps the other industries' typical answers on their own industry", () => {
    const typical: [string, number[], string[]][] = [
      ["banking", [0, 3, 0, 0, 0, 0, 0, 2], ["banca-de-inversion", "private-equity"]],
      ["consulting", [1, 1, 1, 0, 2, 0, 1, 0], ["consultoria"]],
      ["law", [1, 2, 0, 0, 3, 0, 2, 0], ["big-law"]],
      ["data and ai", [2, 0, 0, 2, 1, 2, 2, 0], ["data-science", "inteligencia-artificial"]],
    ];
    for (const [name, answers, expected] of typical) {
      expect(expected, name).toContain(first(answers).slug);
    }
  });

  it("does not hand emprendimiento the top spot to anyone who picked none of its options", () => {
    // Every option an old answer set can choose still exists at the same index.
    for (const a of allAnswers()) {
      const founderOptions = a.filter(
        (choice, q) => QUESTIONS[q]!.options[choice]!.weights.emprendimiento === 3,
      );
      if (founderOptions.length === 0 && rank(a)[0]!.slug === "emprendimiento") {
        throw new Error(`emprendimiento won without a founder option: ${a.join("")}`);
      }
    }
  });
});

describe("reasons", () => {
  it("gives up to two reasons taken from the answers that helped", () => {
    const a = [2, 0, 0, 2, 1, 2, 2, 0];
    const list = reasons(a, rank(a)[0]!.slug);
    expect(list.length).toBeGreaterThan(0);
    expect(list.length).toBeLessThanOrEqual(2);
  });
});

describe("hash encoding", () => {
  it("round-trips and rejects anything incomplete or out of range", () => {
    const a = [0, 1, 2, 0, 3, 1, 0, 2];
    expect(decodeAnswers(encodeAnswers(a))).toEqual(a);
    expect(decodeAnswers("123")).toBeNull();
    expect(decodeAnswers("00000000")).toBeNull();
    expect(decodeAnswers("99999999")).toBeNull();
    expect(decodeAnswers("abcdefgh")).toBeNull();
  });
});
