import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  collectTargets,
  detectDateHints,
  formatReport,
  hashNormalizedText,
  isChallengeResponse,
  isoWeekString,
  parseArgs,
  roundCacheFilenameForUrl,
  runRound,
  USER_AGENT,
} from "./weekly-data-round.mjs";

function makeResponse(status, text = "", headers = {}) {
  const headerMap = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: {
      get: (name) => headerMap.get(name.toLowerCase()) ?? null,
    },
    async text() {
      return text;
    },
  };
}

test("collectTargets extracts and deduplicates unique URLs from the real repo files", () => {
  const targets = collectTargets({ rootDir: process.cwd() });
  assert.ok(targets.length >= 40, `Expected at least 40 unique URLs, got ${targets.length}`);

  const urls = targets.map((t) => t.url);
  assert.equal(new Set(urls).size, urls.length, "URLs must be unique");

  // Alantra shares one source_url across internship + graduate in programas.yaml
  const alantra = targets.find((t) => t.url.includes("alantra.com/careers/students-graduates/"));
  assert.ok(alantra, "Expected Alantra URL from programas.yaml");
  assert.equal(alantra.labels.length, 2);
  assert.deepEqual(alantra.files, ["content/calendario/programas.yaml"]);

  // BCG Women's Boot Camp appears in both eventos.yaml and consultoria/meta.ts
  const bcgBootCamp = targets.find((t) =>
    t.url.includes("17april2026-impulsa-la-viii-edicion-del-bcg-womens-boot-camp-spain"),
  );
  assert.ok(bcgBootCamp, "Expected shared BCG URL");
  assert.ok(bcgBootCamp.files.includes("content/eventos/eventos.yaml"));
  assert.ok(bcgBootCamp.files.includes("content/industrias/consultoria/meta.ts"));

  // Check sample from each source file
  assert.ok(targets.some((t) => t.url === "https://hackudc.com/"));
  assert.ok(targets.some((t) => t.url === "https://careers.bcg.com/spain"));
  assert.ok(
    targets.some(
      (t) =>
        t.url ===
        "https://www.consultancy.eu/news/7425/spains-top-10-strategy-and-management-consulting-firms-for-graduates",
    ),
  );
});

test("collectTargets supports both source_url and url in eventos.yaml", () => {
  const targets = collectTargets({
    programasText: "",
    consultoriaMetaText: "",
    eventosText: `
events:
  - id: ev-1
    name: "Evento Uno"
    source_url: "https://uno.example/eventos"
  - id: ev-2
    name: "Evento Dos"
    url: "https://dos.example/feria"
`,
  });

  assert.equal(targets.length, 2);
  assert.equal(targets[0].url, "https://uno.example/eventos");
  assert.equal(targets[0].label, "Evento Uno");
  assert.equal(targets[1].url, "https://dos.example/feria");
  assert.equal(targets[1].label, "Evento Dos");
});

test("detectDateHints finds Spanish and English date/window hints and avoids copyright/modal false positives", () => {
  const positiveText = [
    "La convocatoria 2026 abre el 15 de septiembre en nuestra web oficial.",
    "Applications for the 2027 Summer Internship open in October.",
    "El plazo de solicitud cierra el 30/11/2026.",
    "Deadline: 12 May 2026 for Madrid candidates.",
  ].join("\n");

  const hints = detectDateHints(positiveText);
  assert.equal(hints.length, 4);
  assert.match(hints[0], /15 de septiembre/i);
  assert.match(hints[1], /2027/);
  assert.match(hints[2], /30\/11\/2026/);
  assert.match(hints[3], /12 May 2026/i);

  // Negative cases: bare copyright years and English modal verb "may"
  const noiseText = [
    "© 2026 Firm España S.L. All rights reserved. Apply on our careers portal.",
    "Copyright 2027 Example Corp.",
    "You may apply at any time of the year.",
    "Trabajamos en Madrid y Barcelona con equipos multidisciplinares.",
  ].join("\n");

  assert.deepEqual(detectDateHints(noiseText), []);
});

test("runRound --dry-run makes zero network calls and honours limit", async () => {
  let fetchCalled = 0;
  const targets = [
    { url: "https://a.example/1", label: "A", files: ["f.yaml"] },
    { url: "https://b.example/2", label: "B", files: ["f.yaml"] },
    { url: "https://c.example/3", label: "C", files: ["f.yaml"] },
  ];

  const round = await runRound(targets, {
    dryRun: true,
    limit: 2,
    fetchImpl: async () => {
      fetchCalled += 1;
      throw new Error("Should never be called in dry-run");
    },
    now: () => new Date("2026-12-07T06:15:00Z"),
  });

  assert.equal(fetchCalled, 0);
  assert.equal(round.dryRun, true);
  assert.equal(round.total, 2);
  assert.equal(round.counts["dry-run"], 2);
  assert.equal(round.results[0].status, "dry-run");
});

test("runRound classifies ok, changed, date-hint, broken, and manual deterministically with cache", async () => {
  const cacheDir = mkdtempSync(path.join(os.tmpdir(), "path-round-test-"));
  const seenHeaders = [];
  const sleeps = [];
  let fakeNow = Date.parse("2026-12-07T06:15:00Z");

  let mutableBody =
    "<html><body><h1>Careers</h1><p>Welcome to our firm in Spain.</p></body></html>";

  const routes = new Map([
    ["https://ok.example/robots.txt", () => makeResponse(404)],
    [
      "https://ok.example/careers",
      () => makeResponse(200, mutableBody, { "content-type": "text/html" }),
    ],
    [
      "https://ok.example/dates",
      () =>
        makeResponse(
          200,
          "<html><body><p>El plazo de convocatoria abre el 10 de octubre de 2026.</p></body></html>",
          { "content-type": "text/html" },
        ),
    ],
    [
      "https://robots.example/robots.txt",
      () => makeResponse(200, "User-agent: *\nDisallow: /private\n"),
    ],
    ["https://robots.example/private/jobs", () => makeResponse(200, "<p>Should not fetch</p>")],
    ["https://blocked.example/robots.txt", () => makeResponse(404)],
    ["https://blocked.example/403", () => makeResponse(403, "Forbidden")],
    ["https://blocked.example/429", () => makeResponse(429, "Too Many Requests")],
    [
      "https://blocked.example/cf",
      () =>
        makeResponse(
          503,
          "<html><head><title>Just a moment...</title></head><body>Checking if the site connection is secure</body></html>",
          { "cf-mitigated": "challenge" },
        ),
    ],
    [
      "https://blocked.example/doc.pdf",
      () => makeResponse(200, "%PDF-1.7", { "content-type": "application/pdf" }),
    ],
    ["https://broken.example/robots.txt", () => makeResponse(404)],
    ["https://broken.example/missing", () => makeResponse(404, "Not Found")],
    [
      "https://broken.example/network",
      () => {
        throw new Error("ECONNRESET");
      },
    ],
    [
      "https://broken.example/timeout",
      () => {
        const err = new Error("Aborted");
        err.name = "AbortError";
        throw err;
      },
    ],
    ["https://robots403.example/robots.txt", () => makeResponse(403, "Forbidden")],
    ["https://robots403.example/careers", () => makeResponse(200, "<p>Should not fetch</p>")],
  ]);

  const fetchImpl = async (url, init) => {
    seenHeaders.push({ url, userAgent: init?.headers?.["User-Agent"] });
    const handler = routes.get(url);
    if (!handler) throw new Error(`Unexpected URL in mock: ${url}`);
    return handler();
  };

  const targets = [
    {
      url: "https://ok.example/careers",
      label: "Firm OK",
      files: ["content/calendario/programas.yaml"],
    },
    {
      url: "https://ok.example/dates",
      label: "Firm Dates",
      files: ["content/calendario/programas.yaml"],
    },
    {
      url: "https://robots.example/private/jobs",
      label: "Firm Robots",
      files: ["content/eventos/eventos.yaml"],
    },
    {
      url: "https://blocked.example/403",
      label: "Firm 403",
      files: ["content/industrias/consultoria/meta.ts"],
    },
    {
      url: "https://blocked.example/429",
      label: "Firm 429",
      files: ["content/industrias/consultoria/meta.ts"],
    },
    {
      url: "https://blocked.example/cf",
      label: "Firm CF",
      files: ["content/industrias/consultoria/meta.ts"],
    },
    {
      url: "https://blocked.example/doc.pdf",
      label: "Firm PDF",
      files: ["content/industrias/consultoria/meta.ts"],
    },
    {
      url: "https://broken.example/missing",
      label: "Firm 404",
      files: ["content/eventos/eventos.yaml"],
    },
    {
      url: "https://broken.example/network",
      label: "Firm NetErr",
      files: ["content/eventos/eventos.yaml"],
    },
    {
      url: "https://broken.example/timeout",
      label: "Firm Timeout",
      files: ["content/eventos/eventos.yaml"],
    },
    {
      url: "https://robots403.example/careers",
      label: "Firm Robots403",
      files: ["content/eventos/eventos.yaml"],
    },
    {
      url: "https://auth.example/login",
      label: "Firm Login",
      files: ["content/eventos/eventos.yaml"],
    },
  ];

  const sleep = async (ms) => {
    sleeps.push(ms);
    fakeNow += ms;
  };
  const now = () => new Date(fakeNow);

  try {
    // Round 1: establishes baseline cache
    const round1 = await runRound(targets, {
      fetchImpl,
      cacheDir,
      sameHostDelayMs: 500,
      sleep,
      now,
    });

    const byLabel = Object.fromEntries(round1.results.map((r) => [r.label, r]));
    assert.equal(byLabel["Firm OK"].status, "ok");
    assert.equal(byLabel["Firm Dates"].status, "date-hint");
    assert.ok(byLabel["Firm Dates"].hints.length >= 1);
    assert.equal(byLabel["Firm Robots"].status, "manual");
    assert.match(byLabel["Firm Robots"].note, /robots\.txt/i);
    assert.equal(byLabel["Firm 403"].status, "manual");
    assert.equal(byLabel["Firm 429"].status, "manual");
    assert.equal(byLabel["Firm CF"].status, "manual");
    assert.match(byLabel["Firm CF"].note, /challenge/i);
    assert.equal(byLabel["Firm PDF"].status, "manual");
    assert.equal(byLabel["Firm 404"].status, "broken");
    assert.equal(byLabel["Firm 404"].httpStatus, 404);
    assert.equal(byLabel["Firm NetErr"].status, "broken");
    assert.equal(byLabel["Firm Timeout"].status, "broken");
    assert.match(byLabel["Firm Timeout"].note, /timeout/i);
    assert.equal(byLabel["Firm Robots403"].status, "manual");
    assert.match(byLabel["Firm Robots403"].note, /robots\.txt.*403/i);
    assert.equal(byLabel["Firm Login"].status, "manual");

    // Verify User-Agent and robots enforcement (disallowed URL was never fetched)
    assert.ok(seenHeaders.every((h) => h.userAgent === USER_AGENT));
    assert.ok(!seenHeaders.some((h) => h.url === "https://robots.example/private/jobs"));
    assert.ok(!seenHeaders.some((h) => h.url === "https://robots403.example/careers"));

    // Verify polite same-host delay fired for repeated same-host requests
    assert.ok(sleeps.length > 0 && sleeps.every((ms) => ms === 500));

    // Verify cache file was written for Firm OK
    const okCacheFile = path.join(cacheDir, roundCacheFilenameForUrl("https://ok.example/careers"));
    assert.equal(existsSync(okCacheFile), true);
    const cached = JSON.parse(readFileSync(okCacheFile, "utf8"));
    assert.equal(cached.textHash, hashNormalizedText("Careers\nWelcome to our firm in Spain."));

    // Round 2a: unchanged text -> still `ok`
    const round2a = await runRound([targets[0]], {
      fetchImpl,
      cacheDir,
      sameHostDelayMs: 0,
      sleep,
      now,
    });
    assert.equal(round2a.results[0].status, "ok");
    assert.equal(round2a.results[0].changed, false);

    // Round 2b: changed text without dates -> `changed`
    mutableBody =
      "<html><body><h1>Careers</h1><p>Updated overview for our Madrid office.</p></body></html>";
    const round2b = await runRound([targets[0]], {
      fetchImpl,
      cacheDir,
      sameHostDelayMs: 0,
      sleep,
      now,
    });
    assert.equal(round2b.results[0].status, "changed");
    assert.equal(round2b.results[0].changed, true);

    // Report formatting checks
    const md = formatReport(round1);
    assert.match(md, /# Weekly Data Round \(2026-50\)/);
    assert.match(md, /## Summary/);
    assert.match(md, /## Action Items for Pablo/);
    assert.match(md, /Firm Dates/);
    assert.match(md, /Firm 404/);
    assert.match(md, /Firm CF/);
    assert.equal(/[—·]/.test(md), false, "Report must not include em dashes or middle dots");
  } finally {
    rmSync(cacheDir, { recursive: true, force: true });
  }
});

test("isChallengeResponse, isoWeekString, and parseArgs work cleanly", () => {
  assert.equal(
    isChallengeResponse({ status: 403, headers: { "cf-mitigated": "challenge" }, text: "" }),
    true,
  );
  assert.equal(
    isChallengeResponse({
      status: 200,
      headers: {},
      text: "<html><title>Careers</title><body>Open roles</body></html>",
    }),
    false,
  );

  assert.equal(isoWeekString(new Date("2026-12-07T06:15:00Z")), "2026-50");
  assert.equal(isoWeekString(new Date("2027-01-04T06:15:00Z")), "2027-01");

  const parsed = parseArgs(["--dry-run", "--limit", "5", "--output", "out/report.md"]);
  assert.equal(parsed.dryRun, true);
  assert.equal(parsed.limit, 5);
  assert.equal(parsed.output, "out/report.md");

  assert.throws(() => parseArgs(["--limit", "0"]), /Invalid --limit/);
  assert.throws(() => parseArgs(["--unknown"]), /Unknown option/);
});
