import assert from "node:assert/strict";
import test from "node:test";
import { billableJobMinutes, formatSummaryTable, summarizeRunMinutes } from "./actions-minutes.mjs";
import { parseUsesLine, pinWorkflowContent } from "./pin-actions.mjs";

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

test("parseUsesLine distinguishes pinned, unpinned, local, and docker actions", () => {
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

  assert.equal(parseUsesLine("      - uses: ./local/action"), null);
  assert.equal(parseUsesLine("      - uses: docker://alpine:3.20"), null);
  assert.equal(parseUsesLine("      # - uses: actions/checkout@v4"), null);
});

test("pinWorkflowContent pins unpinned actions and preserves already-pinned ones", async () => {
  const existingSha = "0123456789abcdef0123456789abcdef01234567";
  const checkoutSha = "1111111111111111111111111111111111111111";
  const nodeSha = "2222222222222222222222222222222222222222";

  const yaml = [
    "steps:",
    "  - uses: actions/checkout@v4",
    `  - uses: actions/upload-artifact@${existingSha} # v4`,
    "  - uses: 'actions/setup-node@v4'",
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
  assert.equal(result.alreadyPinned.length, 1);
  assert.equal(
    result.updatedText,
    [
      "steps:",
      `  - uses: actions/checkout@${checkoutSha} # v4`,
      `  - uses: actions/upload-artifact@${existingSha} # v4`,
      `  - uses: 'actions/setup-node@${nodeSha}' # v4`,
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
