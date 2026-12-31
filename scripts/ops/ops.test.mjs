import assert from "node:assert/strict";
import test from "node:test";
import { billableJobMinutes, formatSummaryTable, summarizeRunMinutes } from "./actions-minutes.mjs";
import {
  checkWorkflowContent,
  parseSha256EnvLine,
  parseUsesLine,
  pinWorkflowContent,
} from "./pin-actions.mjs";

test("billableJobMinutes rounds positive durations up to whole minutes", () => {
  assert.equal(billableJobMinutes("2026-12-01T10:00:00Z", "2026-12-01T10:00:01Z", "success"), 1);
  assert.equal(billableJobMinutes("2026-12-01T10:00:00Z", "2026-12-01T10:01:00Z", "success"), 1);
  assert.equal(billableJobMinutes("2026-12-01T10:00:00Z", "2026-12-01T10:01:01Z", "success"), 2);
  assert.equal(billableJobMinutes("2026-12-01T10:00:00Z", "2026-12-01T10:02:05Z", "failure"), 3);
});

test("billableJobMinutes returns 0 for skipped or incomplete jobs", () => {
  assert.equal(billableJobMinutes("2026-12-01T10:00:00Z", "2026-12-01T10:05:00Z", "skipped"), 0);
  assert.equal(billableJobMinutes(null, "2026-12-01T10:05:00Z", "success"), 0);
  assert.equal(billableJobMinutes("2026-12-01T10:00:00Z", null, "success"), 0);
  assert.equal(billableJobMinutes("2026-12-01T10:05:00Z", "2026-12-01T10:00:00Z", "success"), 0);
});

test("summarizeRunMinutes groups by workflow and sorts descending", () => {
  const runs = [
    {
      workflowName: "CI",
      jobs: [
        {
          started_at: "2026-12-01T00:00:00Z",
          completed_at: "2026-12-01T00:03:10Z",
          conclusion: "success",
        },
        {
          started_at: "2026-12-01T00:00:00Z",
          completed_at: "2026-12-01T00:01:00Z",
          conclusion: "skipped",
        },
      ],
    },
    {
      workflowName: "Lighthouse CI",
      jobs: [
        {
          started_at: "2026-12-02T03:23:00Z",
          completed_at: "2026-12-02T03:29:30Z",
          conclusion: "success",
        },
      ],
    },
    {
      workflowName: "CI",
      jobs: [
        {
          started_at: "2026-12-02T01:00:00Z",
          completed_at: "2026-12-02T01:02:00Z",
          conclusion: "success",
        },
      ],
    },
  ];

  const summary = summarizeRunMinutes(runs);
  assert.equal(summary.totalRuns, 3);
  assert.equal(summary.totalJobs, 3);
  assert.equal(summary.totalMinutes, 13);
  assert.deepEqual(summary.byWorkflow, [
    { workflow: "Lighthouse CI", runs: 1, jobs: 1, minutes: 7 },
    { workflow: "CI", runs: 2, jobs: 2, minutes: 6 },
  ]);

  const formatted = formatSummaryTable(summary, { days: 30 });
  assert.match(formatted, /Lighthouse CI\s+1\s+1\s+7/);
  assert.match(formatted, /TOTAL\s+3\s+3\s+13/);
});

test("parseUsesLine distinguishes pinned, unpinned, local, docker, and malformed actions", () => {
  assert.deepEqual(parseUsesLine("      - uses: actions/checkout@v4"), {
    prefix: "      - uses: ",
    quote: "",
    actionPath: "actions/checkout",
    ownerRepo: "actions/checkout",
    ref: "v4",
    isPinned: false,
  });

  const sha = "a".repeat(40);
  assert.deepEqual(parseUsesLine(`      - uses: actions/checkout@${sha} # v4`), {
    prefix: "      - uses: ",
    quote: "",
    actionPath: "actions/checkout",
    ownerRepo: "actions/checkout",
    ref: sha,
    isPinned: true,
  });

  const digest = `sha256:${"b".repeat(64)}`;
  assert.deepEqual(parseUsesLine(`      - uses: docker://alpine:3.20@${digest}`), {
    prefix: "      - uses: ",
    quote: "",
    actionPath: "docker://alpine:3.20",
    ownerRepo: null,
    ref: digest,
    isPinned: true,
    kind: "docker",
  });

  const unpinnedDocker = parseUsesLine("      - uses: docker://alpine:3.20");
  assert.equal(unpinnedDocker?.isPinned, false);
  assert.equal(unpinnedDocker?.kind, "docker");
  assert.equal(unpinnedDocker?.ownerRepo, null);
  assert.match(unpinnedDocker?.error ?? "", /unpinned docker image/);

  const badDigestDocker = parseUsesLine("      - uses: docker://alpine:3.20@sha256:1234");
  assert.equal(badDigestDocker?.isPinned, false);
  assert.equal(badDigestDocker?.kind, "docker");

  const missingAt = parseUsesLine("      - uses: actions/checkout");
  assert.equal(missingAt?.isPinned, false);
  assert.equal(missingAt?.kind, "malformed");
  assert.equal(missingAt?.ownerRepo, null);
  assert.match(missingAt?.error ?? "", /malformed uses target/);

  const trailingAt = parseUsesLine("      - uses: actions/checkout@");
  assert.equal(trailingAt?.isPinned, false);
  assert.equal(trailingAt?.kind, "malformed");
  assert.equal(trailingAt?.ownerRepo, null);
  assert.match(trailingAt?.error ?? "", /malformed uses target/);

  const singleSegment = parseUsesLine("      - uses: checkout@v4");
  assert.equal(singleSegment?.isPinned, false);
  assert.equal(singleSegment?.kind, "malformed");
  assert.equal(singleSegment?.ownerRepo, null);

  assert.equal(parseUsesLine("      - uses: ./local/action"), null);
  assert.equal(parseUsesLine("      # - uses: actions/checkout@v4"), null);
});

test("pinWorkflowContent pins unpinned actions and preserves already-pinned ones", async () => {
  const existingSha = "0123456789abcdef0123456789abcdef01234567";
  const checkoutSha = "1111111111111111111111111111111111111111";
  const nodeSha = "2222222222222222222222222222222222222222";
  const dockerDigest = `sha256:${"c".repeat(64)}`;

  const yaml = [
    "steps:",
    "  - uses: actions/checkout@v4",
    `  - uses: actions/upload-artifact@${existingSha} # v4`,
    "  - uses: 'actions/setup-node@v4'",
    `  - uses: docker://alpine:3.20@${dockerDigest}`,
    "  - uses: ./scripts/local-action",
  ].join("\n");

  const lookup = new Map([
    ["actions/checkout@v4", checkoutSha],
    ["actions/setup-node@v4", nodeSha],
  ]);

  const result = await pinWorkflowContent(yaml, (ownerRepo, ref) =>
    lookup.get(`${ownerRepo}@${ref}`),
  );

  assert.equal(result.changes.length, 2);
  assert.equal(result.alreadyPinned.length, 2);
  assert.equal(
    result.updatedText,
    [
      "steps:",
      `  - uses: actions/checkout@${checkoutSha} # v4`,
      `  - uses: actions/upload-artifact@${existingSha} # v4`,
      `  - uses: 'actions/setup-node@${nodeSha}' # v4`,
      `  - uses: docker://alpine:3.20@${dockerDigest}`,
      "  - uses: ./scripts/local-action",
    ].join("\n"),
  );
});

test("pinWorkflowContent rejects non-40-char SHAs", async () => {
  await assert.rejects(
    () => pinWorkflowContent("  - uses: actions/checkout@v4", () => "not-a-valid-sha"),
    /Invalid commit SHA/,
  );
});

test("pinWorkflowContent rejects unpinned docker:// and malformed uses: lines without calling resolver", async () => {
  let called = 0;
  const resolver = () => {
    called += 1;
    return "0".repeat(40);
  };

  await assert.rejects(
    () => pinWorkflowContent("  - uses: docker://alpine:3.20", resolver),
    /Cannot auto-pin line 1: unpinned docker image/,
  );
  await assert.rejects(
    () => pinWorkflowContent("  - uses: actions/checkout", resolver),
    /Cannot auto-pin line 1: malformed uses target/,
  );
  await assert.rejects(
    () => pinWorkflowContent("  - uses: actions/checkout@", resolver),
    /Cannot auto-pin line 1: malformed uses target/,
  );
  assert.equal(called, 0);
});

test("parseSha256EnvLine validates 64-char lowercase hex digests and rejects malformed values", () => {
  const validDigest = "8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8";

  assert.deepEqual(parseSha256EnvLine(`  ACTIONLINT_SHA256: "${validDigest}"`), {
    name: "ACTIONLINT_SHA256",
    value: validDigest,
    isValid: true,
  });
  assert.deepEqual(parseSha256EnvLine(`  GITLEAKS_SHA256: '${validDigest}' # pinned`), {
    name: "GITLEAKS_SHA256",
    value: validDigest,
    isValid: true,
  });
  assert.deepEqual(parseSha256EnvLine(`  OSV_SCANNER_SHA256: ${validDigest} # comment`), {
    name: "OSV_SCANNER_SHA256",
    value: validDigest,
    isValid: true,
  });

  const uppercase = parseSha256EnvLine(`  GITLEAKS_SHA256: "${validDigest.toUpperCase()}"`);
  assert.equal(uppercase?.isValid, false);
  assert.match(uppercase?.error ?? "", /invalid SHA256 digest for GITLEAKS_SHA256/);

  const tooShort = parseSha256EnvLine('  ACTIONLINT_SHA256: "deadbeef"');
  assert.equal(tooShort?.isValid, false);
  assert.match(tooShort?.error ?? "", /invalid SHA256 digest for ACTIONLINT_SHA256/);

  const emptyQuoted = parseSha256EnvLine('  OSV_SCANNER_SHA256: ""');
  assert.equal(emptyQuoted?.isValid, false);

  const emptyUnquoted = parseSha256EnvLine("  OSV_SCANNER_SHA256:");
  assert.equal(emptyUnquoted?.isValid, false);

  const prefixed = parseSha256EnvLine(`  GITLEAKS_SHA256: "sha256:${validDigest}"`);
  assert.equal(prefixed?.isValid, false);

  assert.equal(parseSha256EnvLine(`  # ACTIONLINT_SHA256: "bad"`), null);
  assert.equal(parseSha256EnvLine('  ACTIONLINT_VERSION: "v1.7.12"'), null);
});

test("checkWorkflowContent accepts valid digests and rejects malformed digests and releases/latest", () => {
  const sha40 = "a".repeat(40);
  const validDigest = "551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb";

  const validYaml = [
    "env:",
    "  # Never use releases/latest here",
    '  GITLEAKS_VERSION: "v8.30.1"',
    `  GITLEAKS_SHA256: "${validDigest}"`,
    "steps:",
    `  - uses: actions/checkout@${sha40} # v7`,
    '  - run: echo "${GITLEAKS_SHA256:?GITLEAKS_SHA256 must be set}  asset" | sha256sum -c -',
  ].join("\n");

  assert.deepEqual(checkWorkflowContent(validYaml), []);

  const invalidYaml = [
    "env:",
    '  GITLEAKS_VERSION: "v8.30.1"',
    '  GITLEAKS_SHA256: "NOT-A-VALID-DIGEST"',
    "steps:",
    "  - uses: actions/checkout@v4",
    '  - run: tag="${GITLEAKS_VERSION:-$(gh api repos/gitleaks/gitleaks/releases/latest --jq .tag_name)}"',
  ].join("\n");

  const violations = checkWorkflowContent(invalidYaml);
  assert.equal(violations.length, 3);
  assert.equal(violations[0].lineNumber, 3);
  assert.match(violations[0].detail, /invalid SHA256 digest for GITLEAKS_SHA256/);
  assert.equal(violations[1].lineNumber, 5);
  assert.match(violations[1].detail, /actions\/checkout@v4/);
  assert.equal(violations[2].lineNumber, 6);
  assert.match(violations[2].detail, /releases\/latest/);
});
