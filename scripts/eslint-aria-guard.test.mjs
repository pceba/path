import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ESLint } from "eslint";

const eslint = new ESLint({
  cwd: process.cwd(),
});

async function lintTsx(code) {
  const [result] = await eslint.lintText(code, {
    filePath: "src/components/__eslint-aria-guard-fixture__.tsx",
  });
  return result.messages.filter((m) => m.ruleId === "no-restricted-syntax");
}

describe("ESLint prohibited ARIA label guard", () => {
  it("rejects aria-label and aria-labelledby on code, pre, div, and span without a role", async () => {
    const invalidSnippets = [
      'export const A = () => <code aria-labelledby="lbl">ABCD</code>;',
      'export const B = () => <code aria-label="Secret">ABCD</code>;',
      'export const C = () => <pre aria-labelledby="lbl">preview</pre>;',
      'export const D = () => <pre aria-label="Instructions">preview</pre>;',
      'export const E = () => <div aria-label="Box">x</div>;',
      'export const F = () => <span aria-labelledby="lbl">x</span>;',
    ];

    for (const snippet of invalidSnippets) {
      const errors = await lintTsx(snippet);
      assert.equal(errors.length, 1, `Expected 1 error for: ${snippet}`);
      assert.match(errors[0].message, /<code>, and <pre>/);
    }
  });

  it("allows code and pre without prohibited aria labels or with an explicit role", async () => {
    const validSnippets = [
      'export const A = () => <div role="group" aria-labelledby="lbl"><code>ABCD</code></div>;',
      'export const B = () => <pre tabIndex={0} role="region" aria-label="SQL">SELECT 1</pre>;',
      'export const C = () => <pre tabIndex={0} role="region" aria-labelledby="lbl">CV</pre>;',
      "export const D = () => <code>plain</code>;",
    ];

    for (const snippet of validSnippets) {
      const errors = await lintTsx(snippet);
      assert.deepEqual(errors, [], `Expected 0 errors for: ${snippet}`);
    }
  });
});
