#!/usr/bin/env node
/**
 * Summarize GitHub Actions billable minutes (rounded up per job) over the last N days.
 * Usage: node scripts/ops/actions-minutes.mjs [--days 30] [--limit 200]
 */

import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MS_PER_MINUTE = 60_000;

/**
 * Compute billable minutes for a single job, rounding any positive duration up to whole minutes.
 * @param {string | null | undefined} startedAt
 * @param {string | null | undefined} completedAt
 * @param {string | null | undefined} [conclusion]
 * @returns {number}
 */
export function billableJobMinutes(startedAt, completedAt, conclusion) {
  if (conclusion === "skipped" || !startedAt || !completedAt) {
    return 0;
  }
  const startMs = Date.parse(startedAt);
  const endMs = Date.parse(completedAt);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    return 0;
  }
  return Math.ceil((endMs - startMs) / MS_PER_MINUTE);
}

/**
 * Aggregate billable job minutes by workflow across workflow runs.
 * @param {Array<{ workflowName?: string, name?: string, jobs?: Array<{ started_at?: string, completed_at?: string, conclusion?: string }> }>} runs
 * @returns {{ totalMinutes: number, totalRuns: number, totalJobs: number, byWorkflow: Array<{ workflow: string, runs: number, jobs: number, minutes: number }> }}
 */
export function summarizeRunMinutes(runs) {
  const buckets = new Map();
  let totalMinutes = 0;
  let totalJobs = 0;

  for (const run of runs) {
    const workflow = run.workflowName || run.name || "Unknown workflow";
    let entry = buckets.get(workflow);
    if (!entry) {
      entry = { workflow, runs: 0, jobs: 0, minutes: 0 };
      buckets.set(workflow, entry);
    }
    entry.runs += 1;

    const jobs = Array.isArray(run.jobs) ? run.jobs : [];
    for (const job of jobs) {
      const mins = billableJobMinutes(
        job.startedAt ?? job.started_at,
        job.completedAt ?? job.completed_at,
        job.conclusion,
      );
      if (mins > 0) {
        entry.jobs += 1;
        entry.minutes += mins;
        totalJobs += 1;
        totalMinutes += mins;
      }
    }
  }

  const byWorkflow = Array.from(buckets.values()).sort(
    (a, b) => b.minutes - a.minutes || a.workflow.localeCompare(b.workflow),
  );

  return {
    totalMinutes,
    totalRuns: runs.length,
    totalJobs,
    byWorkflow,
  };
}

/**
 * Format a workflow summary into a readable terminal table.
 * @param {{ totalMinutes: number, totalRuns: number, totalJobs: number, byWorkflow: Array<{ workflow: string, runs: number, jobs: number, minutes: number }> }} summary
 * @param {{ days?: number }} [options]
 * @returns {string}
 */
export function formatSummaryTable(summary, { days = 30 } = {}) {
  const rows = summary.byWorkflow.map((row) => ({
    workflow: row.workflow,
    runs: String(row.runs),
    jobs: String(row.jobs),
    minutes: String(row.minutes),
  }));

  const wCol = Math.max("Workflow".length, "TOTAL".length, ...rows.map((r) => r.workflow.length));
  const rCol = Math.max("Runs".length, String(summary.totalRuns).length);
  const jCol = Math.max("Jobs".length, String(summary.totalJobs).length);
  const mCol = Math.max("Minutes".length, String(summary.totalMinutes).length);

  const line = (w, r, j, m) =>
    `${w.padEnd(wCol)}  ${r.padStart(rCol)}  ${j.padStart(jCol)}  ${m.padStart(mCol)}`;
  const sep = `${"-".repeat(wCol)}  ${"-".repeat(rCol)}  ${"-".repeat(jCol)}  ${"-".repeat(mCol)}`;

  const out = [
    `GitHub Actions minutes (last ${days} days, rounded up per job)`,
    line("Workflow", "Runs", "Jobs", "Minutes"),
    sep,
    ...rows.map((r) => line(r.workflow, r.runs, r.jobs, r.minutes)),
    sep,
    line(
      "TOTAL",
      String(summary.totalRuns),
      String(summary.totalJobs),
      String(summary.totalMinutes),
    ),
    `Budget reference: 2,000 min/mo (GitHub Free private) | 3,000 min/mo (GitHub Pro)`,
  ];

  return out.join("\n");
}

function parseArgs(argv) {
  let days = 30;
  let limit = 200;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--days" && argv[i + 1]) {
      days = Number.parseInt(argv[i + 1], 10);
      i += 1;
    } else if (arg === "--limit" && argv[i + 1]) {
      limit = Number.parseInt(argv[i + 1], 10);
      i += 1;
    }
  }
  if (!Number.isInteger(days) || days < 1) {
    throw new Error("--days must be a positive integer");
  }
  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error("--limit must be a positive integer");
  }
  return { days, limit };
}

function ghJson(args) {
  const stdout = execFileSync("gh", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  return JSON.parse(stdout);
}

function runCli() {
  const { days, limit } = parseArgs(process.argv.slice(2));
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const runs = ghJson([
    "run",
    "list",
    "--limit",
    String(limit),
    "--created",
    `>=${cutoff}`,
    "--json",
    "databaseId,workflowName,createdAt,status",
  ]);

  const enriched = runs.map((run) => {
    const details = ghJson(["run", "view", String(run.databaseId), "--json", "jobs"]);
    return {
      ...run,
      jobs: details.jobs ?? [],
    };
  });

  const summary = summarizeRunMinutes(enriched);
  console.log(formatSummaryTable(summary, { days }));
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  try {
    runCli();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`actions-minutes failed: ${message}`);
    process.exit(1);
  }
}
