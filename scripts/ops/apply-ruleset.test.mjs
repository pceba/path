import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_RULESET_PATH,
  applyRuleset,
  buildRulesetRequest,
  findExistingRuleset,
  parseArgs,
  parseRepoFromRemoteUrl,
  validateRuleset,
} from "./apply-ruleset.mjs";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function loadCommittedMainRuleset() {
  const raw = fs.readFileSync(path.join(REPO_ROOT, DEFAULT_RULESET_PATH), "utf8");
  return JSON.parse(raw);
}

test(".github/rulesets/main.json is valid and enforces main branch protections", () => {
  const ruleset = loadCommittedMainRuleset();
  const validated = validateRuleset(ruleset);

  assert.equal(validated.name, "main");
  assert.equal(validated.target, "branch");
  assert.equal(validated.enforcement, "active");
  assert.deepEqual(validated.conditions.ref_name.include, ["refs/heads/main"]);

  const ruleTypes = validated.rules.map((rule) => rule.type);
  assert.ok(ruleTypes.includes("deletion"));
  assert.ok(ruleTypes.includes("non_fast_forward"));
  assert.ok(ruleTypes.includes("pull_request"));
  assert.ok(ruleTypes.includes("required_status_checks"));

  const statusChecksRule = validated.rules.find((rule) => rule.type === "required_status_checks");
  const contexts = statusChecksRule.parameters.required_status_checks.map((item) => item.context);
  assert.deepEqual(contexts, ["ci-gate", "security"]);
});

test("validateRuleset rejects malformed ruleset definitions", () => {
  const base = loadCommittedMainRuleset();

  assert.throws(() => validateRuleset(null), /JSON object/);
  assert.throws(() => validateRuleset({ ...base, name: "" }), /non-empty string 'name'/);
  assert.throws(() => validateRuleset({ ...base, target: "invalid" }), /'target' must be one of/);
  assert.throws(
    () => validateRuleset({ ...base, enforcement: "off" }),
    /'enforcement' must be one of/,
  );
  assert.throws(
    () => validateRuleset({ ...base, conditions: { ref_name: { include: [] } } }),
    /conditions\.ref_name\.include/,
  );
  assert.throws(() => validateRuleset({ ...base, rules: [] }), /non-empty 'rules' array/);
  assert.throws(
    () =>
      validateRuleset({
        ...base,
        rules: [
          {
            type: "required_status_checks",
            parameters: { required_status_checks: [] },
          },
        ],
      }),
    /required_status_checks/,
  );
});

test("findExistingRuleset matches by name and target", () => {
  const existing = [
    { id: 10, name: "release-tags", target: "tag" },
    { id: 20, name: "main", target: "tag" },
    { id: 42, name: "main", target: "branch" },
  ];

  assert.deepEqual(findExistingRuleset(existing, { name: "main", target: "branch" }), {
    id: 42,
    name: "main",
    target: "branch",
  });
  assert.equal(findExistingRuleset(existing, { name: "other", target: "branch" }), null);
  assert.equal(findExistingRuleset([], { name: "main", target: "branch" }), null);
  assert.equal(findExistingRuleset(null, { name: "main", target: "branch" }), null);
});

test("buildRulesetRequest generates POST for create and PUT for update", () => {
  const ruleset = loadCommittedMainRuleset();

  const createReq = buildRulesetRequest({
    repo: "pceba/path",
    ruleset,
    existingRuleset: null,
  });
  assert.equal(createReq.action, "create");
  assert.equal(createReq.method, "POST");
  assert.equal(createReq.endpoint, "repos/pceba/path/rulesets");
  assert.equal(createReq.existingId, null);
  assert.deepEqual(createReq.payload, ruleset);
  assert.ok(createReq.ghArgs.includes("POST"));
  assert.ok(createReq.ghArgs.includes("repos/pceba/path/rulesets"));

  const updateReq = buildRulesetRequest({
    repo: "pceba/path",
    ruleset,
    existingRuleset: { id: 99 },
  });
  assert.equal(updateReq.action, "update");
  assert.equal(updateReq.method, "PUT");
  assert.equal(updateReq.endpoint, "repos/pceba/path/rulesets/99");
  assert.equal(updateReq.existingId, 99);
  assert.deepEqual(updateReq.payload, ruleset);
  assert.ok(updateReq.ghArgs.includes("PUT"));
  assert.ok(updateReq.ghArgs.includes("repos/pceba/path/rulesets/99"));
});

test("parseArgs defaults to dry-run and parses flags", () => {
  assert.deepEqual(parseArgs([]), {
    apply: false,
    dryRun: true,
    filePath: DEFAULT_RULESET_PATH,
    repo: null,
  });

  assert.deepEqual(parseArgs(["--apply"]), {
    apply: true,
    dryRun: false,
    filePath: DEFAULT_RULESET_PATH,
    repo: null,
  });

  assert.deepEqual(parseArgs(["--apply", "--dry-run"]), {
    apply: false,
    dryRun: true,
    filePath: DEFAULT_RULESET_PATH,
    repo: null,
  });

  assert.deepEqual(parseArgs(["--file", "custom.json", "--repo=pceba/path"]), {
    apply: false,
    dryRun: true,
    filePath: "custom.json",
    repo: "pceba/path",
  });

  assert.throws(() => parseArgs(["--unknown"]), /Unknown argument/);
  assert.throws(() => parseArgs(["--repo", "invalid-repo"]), /Invalid --repo value/);
});

test("applyRuleset previews without mutating in dry-run mode", () => {
  const ruleset = loadCommittedMainRuleset();
  const logs = [];
  let executed = 0;

  const result = applyRuleset({
    repo: "pceba/path",
    ruleset,
    apply: false,
    listRulesets: () => [{ id: 77, name: "main", target: "branch" }],
    executeRequest: () => {
      executed += 1;
    },
    log: (line) => logs.push(line),
  });

  assert.equal(executed, 0);
  assert.equal(result.mode, "dry-run");
  assert.equal(result.lookupSkipped, false);
  assert.equal(result.request.method, "PUT");
  assert.equal(result.request.endpoint, "repos/pceba/path/rulesets/77");
  assert.match(logs.join("\n"), /PUT \/repos\/pceba\/path\/rulesets\/77/);
});

test("applyRuleset dry-run falls back to create preview when gh lookup fails", () => {
  const ruleset = loadCommittedMainRuleset();
  const logs = [];
  let executed = 0;

  const result = applyRuleset({
    repo: "pceba/path",
    ruleset,
    apply: false,
    listRulesets: () => {
      throw new Error("gh auth required");
    },
    executeRequest: () => {
      executed += 1;
    },
    log: (line) => logs.push(line),
  });

  assert.equal(executed, 0);
  assert.equal(result.mode, "dry-run");
  assert.equal(result.lookupSkipped, true);
  assert.equal(result.request.method, "POST");
  assert.equal(result.request.endpoint, "repos/pceba/path/rulesets");
  assert.match(logs.join("\n"), /could not query existing rulesets/);
});

test("applyRuleset executes POST or PUT in apply mode and propagates lookup errors", () => {
  const ruleset = loadCommittedMainRuleset();
  const executedRequests = [];

  const created = applyRuleset({
    repo: "pceba/path",
    ruleset,
    apply: true,
    listRulesets: () => [],
    executeRequest: (req) => {
      executedRequests.push(req);
      return { id: 101 };
    },
    log: () => {},
  });
  assert.equal(created.mode, "apply");
  assert.equal(created.request.method, "POST");
  assert.equal(executedRequests.length, 1);

  const updated = applyRuleset({
    repo: "pceba/path",
    ruleset,
    apply: true,
    listRulesets: () => [{ id: 101, name: "main", target: "branch" }],
    executeRequest: (req) => {
      executedRequests.push(req);
      return { id: 101 };
    },
    log: () => {},
  });
  assert.equal(updated.mode, "apply");
  assert.equal(updated.request.method, "PUT");
  assert.equal(updated.request.endpoint, "repos/pceba/path/rulesets/101");
  assert.equal(executedRequests.length, 2);

  assert.throws(
    () =>
      applyRuleset({
        repo: "pceba/path",
        ruleset,
        apply: true,
        listRulesets: () => {
          throw new Error("403 Forbidden");
        },
        executeRequest: () => {},
        log: () => {},
      }),
    /403 Forbidden/,
  );
});

test("parseRepoFromRemoteUrl handles HTTPS and SSH GitHub remotes", () => {
  assert.equal(parseRepoFromRemoteUrl("https://github.com/pceba/path.git"), "pceba/path");
  assert.equal(parseRepoFromRemoteUrl("https://github.com/pceba/path"), "pceba/path");
  assert.equal(parseRepoFromRemoteUrl("git@github.com:pceba/path.git"), "pceba/path");
  assert.equal(parseRepoFromRemoteUrl("https://example.com/foo/bar.git"), null);
});
