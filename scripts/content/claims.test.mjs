import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  cacheFilenameForUrl,
  extractUrlsFromLeadsMarkdown,
  extractVisibleText,
  isAllowedByRobots,
  isLoginUrl,
} from "./fetch-page.mjs";
import {
  countWords,
  extractMetaSourceCount,
  normalizeForQuoteMatch,
  parseClaimsYaml,
  validateClaims,
} from "./check-claims.mjs";

function makeTempCache(url, bodyText) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "path-claims-test-"));
  const file = path.join(dir, cacheFilenameForUrl(url));
  writeFileSync(file, `URL: ${url}\nFETCHED: 2026-12-03\n\n${bodyText}\n`, "utf8");
  return dir;
}

function makeValidClaim(overrides = {}) {
  return {
    id: "cons-proceso-001",
    chapter: "proceso",
    claim: "Bain emplea evaluaciones digitales antes de las entrevistas en varias oficinas.",
    kind: "fact",
    tier: 1,
    source: 18,
    quote: "La oficina de España evalúa “pensamiento lógico” y análisis en consultoría.",
    url: "https://www.bain.com/careers/hiring-process/digital-assessment/",
    checked_at: "2026-12-03",
    checked_by: "agent:test",
    reviewed_by: null,
    ...overrides,
  };
}

test("valid fact claim passes with curly/straight quote and whitespace normalization", () => {
  const url = "https://www.bain.com/careers/hiring-process/digital-assessment/";
  const cacheDir = makeTempCache(
    url,
    'Texto previo.\nLa oficina de España   evalúa "pensamiento lógico" y\nanálisis en consultoría.\nTexto posterior.',
  );
  try {
    const claim = makeValidClaim({ url });
    const res = validateClaims([claim], { cacheDir, metaSourceCount: 22 });
    assert.equal(res.ok, true, res.errors.join("; "));
    assert.equal(res.errors.length, 0);
    assert.equal(res.checkedCount, 1);
  } finally {
    rmSync(cacheDir, { recursive: true, force: true });
  }
});

test("accent or ñ mismatch FAILS verbatim quote check", () => {
  const url = "https://www.bain.com/careers/hiring-process/digital-assessment/";
  const cacheDir = makeTempCache(
    url,
    "La oficina de España evalúa pensamiento lógico en consultoría.",
  );
  try {
    const missingAccent = makeValidClaim({
      url,
      quote: "La oficina de España evalua pensamiento lógico en consultoria.",
    });
    const res1 = validateClaims([missingAccent], { cacheDir, metaSourceCount: 22 });
    assert.equal(res1.ok, false);
    assert.match(res1.errors[0], /quote not found verbatim/i);

    const missingEnye = makeValidClaim({
      url,
      quote: "La oficina de Espana evalúa pensamiento lógico en consultoría.",
    });
    const res2 = validateClaims([missingEnye], { cacheDir, metaSourceCount: 22 });
    assert.equal(res2.ok, false);
    assert.match(res2.errors[0], /quote not found verbatim/i);
  } finally {
    rmSync(cacheDir, { recursive: true, force: true });
  }
});

test("quote exceeding 25 words for kind: fact FAILS, while 25 words PASSES", () => {
  const url = "https://example.com/bcg";
  const words25 = Array.from({ length: 25 }, (_, i) => `palabra${i + 1}`).join(" ");
  const words26 = `${words25} palabra26`;
  const cacheDir = makeTempCache(url, `${words26}.`);
  try {
    assert.equal(countWords(words25), 25);
    assert.equal(countWords(words26), 26);

    const okRes = validateClaims([makeValidClaim({ url, quote: words25 })], {
      cacheDir,
      metaSourceCount: 22,
    });
    assert.equal(okRes.ok, true, okRes.errors.join("; "));

    const failRes = validateClaims([makeValidClaim({ url, quote: words26 })], {
      cacheDir,
      metaSourceCount: 22,
    });
    assert.equal(failRes.ok, false);
    assert.match(failRes.errors[0], /26 words \(max 25\)/);
  } finally {
    rmSync(cacheDir, { recursive: true, force: true });
  }
});

test("kind: fact with tier 3 or tier 4 FAILS", () => {
  const url = "https://example.com/press";
  const cacheDir = makeTempCache(url, "Cita verificada en prensa.");
  try {
    for (const badTier of [3, 4]) {
      const res = validateClaims(
        [makeValidClaim({ url, tier: badTier, quote: "Cita verificada en prensa." })],
        { cacheDir, metaSourceCount: 22 },
      );
      assert.equal(res.ok, false);
      assert.match(res.errors[0], /requires tier 1 or 2/);
    }
  } finally {
    rmSync(cacheDir, { recursive: true, force: true });
  }
});

test("out-of-range source index vs meta.ts FAILS", () => {
  const url = "https://example.com/kpmg";
  const cacheDir = makeTempCache(url, "Programa para estudiantes.");
  try {
    for (const badSource of [0, -1, 23]) {
      const res = validateClaims(
        [makeValidClaim({ url, source: badSource, quote: "Programa para estudiantes." })],
        { cacheDir, metaSourceCount: 22 },
      );
      assert.equal(res.ok, false);
    }
  } finally {
    rmSync(cacheDir, { recursive: true, force: true });
  }
});

test("invalid checked_at dates FAIL", () => {
  const url = "https://example.com/date";
  const cacheDir = makeTempCache(url, "Texto oficial.");
  try {
    for (const badDate of ["2026-02-30", "2026-13-01", "03-12-2026", "not-a-date"]) {
      const res = validateClaims(
        [makeValidClaim({ url, checked_at: badDate, quote: "Texto oficial." })],
        { cacheDir, metaSourceCount: 22 },
      );
      assert.equal(res.ok, false, `Expected ${badDate} to fail`);
      assert.match(res.errors[0], /invalid checked_at date/);
    }
  } finally {
    rmSync(cacheDir, { recursive: true, force: true });
  }
});

test("banned pattern guard rejects firm + salary figure and universidades target, allows headcount", () => {
  const url = "https://example.com/ey";
  const cacheDir = makeTempCache(
    url,
    "EY incorpora más de 550 nuevos profesionales en 15 oficinas.",
  );
  try {
    const firmPay1 = makeValidClaim({
      url,
      quote: "EY incorpora más de 550 nuevos profesionales",
      claim: "McKinsey ofrece un salario de 60.000 € brutos al año en Madrid.",
    });
    const res1 = validateClaims([firmPay1], { cacheDir, metaSourceCount: 22 });
    assert.equal(res1.ok, false);
    assert.match(res1.errors[0], /firm name combined with pay\/salary figure/i);

    const firmPay2 = makeValidClaim({
      url,
      quote: "EY incorpora más de 550 nuevos profesionales",
      claim: "En Deloitte un analista junior cobra 32k el primer año.",
    });
    const res2 = validateClaims([firmPay2], { cacheDir, metaSourceCount: 22 });
    assert.equal(res2.ok, false);
    assert.match(res2.errors[0], /firm name combined with pay\/salary figure/i);

    const bannedPhrase = makeValidClaim({
      url,
      quote: "EY incorpora más de 550 nuevos profesionales",
      claim: "Algunas firmas visitan solo universidades target en otoño.",
    });
    const res3 = validateClaims([bannedPhrase], { cacheDir, metaSourceCount: 22 });
    assert.equal(res3.ok, false);
    assert.match(res3.errors[0], /universidades target/i);

    const validHeadcount = makeValidClaim({
      url,
      quote: "EY incorpora más de 550 nuevos profesionales",
      claim: "EY incorpora más de 550 nuevos profesionales en 15 oficinas de España.",
    });
    const res4 = validateClaims([validHeadcount], { cacheDir, metaSourceCount: 22 });
    assert.equal(res4.ok, true, res4.errors.join("; "));
  } finally {
    rmSync(cacheDir, { recursive: true, force: true });
  }
});

test("missing cache file FAILS when ledger has entries, empty scaffold passes unless strict", () => {
  const emptyDir = mkdtempSync(path.join(os.tmpdir(), "path-empty-cache-"));
  try {
    const emptyOk = validateClaims([], { cacheDir: emptyDir, metaSourceCount: 22 });
    assert.equal(emptyOk.ok, true);

    const strictFail = validateClaims([], {
      cacheDir: emptyDir,
      metaSourceCount: 22,
      minClaims: 60,
    });
    assert.equal(strictFail.ok, false);

    const missingCacheFail = validateClaims([makeValidClaim()], {
      cacheDir: emptyDir,
      metaSourceCount: 22,
    });
    assert.equal(missingCacheFail.ok, false);
    assert.match(missingCacheFail.errors[0], /missing cached page file/i);
  } finally {
    rmSync(emptyDir, { recursive: true, force: true });
  }
});

test("parseClaimsYaml parses comments, quotes, URLs with fragments, and empty claims", () => {
  assert.deepEqual(parseClaimsYaml("# comment\nclaims: []\n"), []);

  const yaml = `
# Header comment
claims:
  - id: cons-sueldos-001
    chapter: sueldos
    claim: "El XIX Convenio fija tablas mínimas por grupo." # trailing comment
    kind: fact
    tier: 1
    source: 22
    quote: 'La revisión salarial será del 3 %.'
    url: https://www.boe.es/doc#anexo
    checked_at: 2026-12-03
    checked_by: agent:test
    reviewed_by: null
`;
  const parsed = parseClaimsYaml(yaml);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].id, "cons-sueldos-001");
  assert.equal(parsed[0].tier, 1);
  assert.equal(parsed[0].source, 22);
  assert.equal(parsed[0].url, "https://www.boe.es/doc#anexo");
  assert.equal(parsed[0].reviewed_by, null);
});

test("extractMetaSourceCount counts every source in consulting meta.ts", () => {
  const metaTs = readFileSync("content/industrias/consultoria/meta.ts", "utf8");
  const expected = (metaTs.match(/^\s*url:\s*"https?:\/\//gm) ?? []).length;
  assert.ok(expected >= 28, `expected at least 28 sources, got ${expected}`);
  assert.equal(extractMetaSourceCount(metaTs), expected);
});

test("normalizeForQuoteMatch normalizes curly quotes and spaces while preserving accents", () => {
  assert.equal(
    normalizeForQuoteMatch("  “Consultoría”\t y\n‘España’  "),
    "\"Consultoría\" y 'España'",
  );
});

test("robots.txt Disallow/Allow parsing works accurately", () => {
  const robots = `
User-agent: *
Disallow: /private/
Disallow: /careers/search-jobs*
Allow: /careers/search-jobs/public
`;
  assert.equal(isAllowedByRobots(robots, "/careers/interviewing"), true);
  assert.equal(isAllowedByRobots(robots, "/private/panel"), false);
  assert.equal(isAllowedByRobots(robots, "/careers/search-jobs?q=madrid"), false);
  assert.equal(isAllowedByRobots(robots, "/careers/search-jobs/public"), true);
  assert.equal(isAllowedByRobots("", "/anything"), true);
});

test("extractVisibleText strips scripts, styles, comments, and tags cleanly", () => {
  const html = `
<!doctype html>
<html>
  <head>
    <title>Ignored Head</title>
    <style>.a { color: red; }</style>
    <script>console.log("secret");</script>
  </head>
  <body>
    <!-- hidden comment -->
    <h1>Consultoría en España</h1>
    <p>Prácticas de verano &amp; off-cycle en Madrid.</p>
    <script>window.__DATA__ = 1;</script>
    <noscript>Enable JS</noscript>
  </body>
</html>`;
  const text = extractVisibleText(html);
  assert.equal(text, "Consultoría en España\nPrácticas de verano & off-cycle en Madrid.");
});

test("isLoginUrl and extractUrlsFromLeadsMarkdown filter gated and manual URLs", () => {
  assert.equal(isLoginUrl("https://firm.com/login"), true);
  assert.equal(isLoginUrl("https://firm.com/account/login?next=/jobs"), true);
  assert.equal(isLoginUrl("https://firm.com/es/careers/students"), false);

  const leadsMd = `
| ID | URL | Publisher | Tier | Chapters / Questions | Status | Why |
| --- | --- | --- | --- | --- | --- | --- |
| L01 | https://www.bain.com/es-es/offices/madrid/ | Bain | 1 | empresas | pending | Office |
| L02 | https://www.mckinsey.com/careers/interviewing | McKinsey | 1 | proceso | manual | Blocked |
`;
  const extracted = extractUrlsFromLeadsMarkdown(leadsMd);
  assert.deepEqual(extracted.urls, ["https://www.bain.com/es-es/offices/madrid/"]);
  assert.deepEqual(extracted.manual, ["https://www.mckinsey.com/careers/interviewing"]);
});
