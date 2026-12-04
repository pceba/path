import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_MAX_BATCH,
  DEFAULT_RESEND_API_URL,
  buildNoticeEmail,
  formatSummary,
  normalizeSupabaseUrl,
  parseArgs,
  runInactiveAccountsCleanup,
} from "./inactive-accounts.mjs";

const USER_1 = "00000000-0000-4000-8000-000000000001";
const USER_2 = "00000000-0000-4000-8000-000000000002";
const USER_3 = "00000000-0000-4000-8000-000000000003";
const USER_4 = "00000000-0000-4000-8000-000000000004";
const USER_5 = "00000000-0000-4000-8000-000000000005";

const BASE_ENV = {
  SUPABASE_URL: "https://project.supabase.co/",
  SUPABASE_SERVICE_ROLE_KEY: "test-service-role-key",
  RESEND_API_KEY: "test-resend-key",
  RESEND_FROM: "Path <hola@pathcareers.app>",
};

function jsonResponse(body, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return body;
    },
  };
}

describe("parseArgs", () => {
  it("uses dry-run defaults and parses flags", () => {
    assert.deepEqual(parseArgs([]), {
      apply: false,
      dryRun: false,
      maxBatch: DEFAULT_MAX_BATCH,
    });
    assert.deepEqual(parseArgs(["--apply", "--max-batch", "15"]), {
      apply: true,
      dryRun: false,
      maxBatch: 15,
    });
    assert.deepEqual(parseArgs(["--apply", "--dry-run", "--max-batch=5"]), {
      apply: true,
      dryRun: true,
      maxBatch: 5,
    });
  });

  it("rejects invalid max-batch or unknown flags", () => {
    assert.throws(() => parseArgs(["--max-batch", "0"]), />= 1/);
    assert.throws(() => parseArgs(["--max-batch=abc"]), /positive integer/);
    assert.throws(() => parseArgs(["--max-batch"]), /positive integer/);
    assert.throws(() => parseArgs(["--bogus"]), /Unknown argument/);
  });
});

describe("normalizeSupabaseUrl", () => {
  it("strips trailing slashes and /rest/v1 suffix", () => {
    assert.equal(normalizeSupabaseUrl("https://abc.supabase.co"), "https://abc.supabase.co");
    assert.equal(normalizeSupabaseUrl("https://abc.supabase.co/"), "https://abc.supabase.co");
    assert.equal(
      normalizeSupabaseUrl("https://abc.supabase.co/rest/v1/"),
      "https://abc.supabase.co",
    );
  });

  it("rejects missing or non-http URLs", () => {
    assert.throws(() => normalizeSupabaseUrl(""), /Missing SUPABASE_URL/);
    assert.throws(() => normalizeSupabaseUrl("ftp://abc.supabase.co"), /http or https/);
  });
});

describe("buildNoticeEmail", () => {
  it("builds direct Spanish notice copy without em dashes or middle dots", () => {
    const email = buildNoticeEmail();
    assert.match(email.subject, /30 días/);
    assert.match(email.text, /24 meses/);
    assert.match(email.text, /30 días/);
    assert.match(email.text, /https:\/\/pathcareers\.app\/entrar/);
    assert.match(email.text, /https:\/\/pathcareers\.app\/legal\/privacidad/);
    assert.match(email.html, /https:\/\/pathcareers\.app\/entrar/);
    assert.match(email.html, /https:\/\/pathcareers\.app\/legal\/privacidad/);

    for (const field of [email.subject, email.text, email.html]) {
      assert.equal(field.includes("\u2014"), false, "must not contain em dash");
      assert.equal(field.includes("\u00b7"), false, "must not contain middle dot");
    }
  });
});

describe("runInactiveAccountsCleanup", () => {
  it("stays in dry-run unless BOTH --apply AND INACTIVE_CLEANUP_LIVE=true are set", async () => {
    const scenarios = [
      { apply: false, dryRun: false, liveVar: undefined },
      { apply: true, dryRun: false, liveVar: undefined },
      { apply: true, dryRun: false, liveVar: "false" },
      { apply: false, dryRun: false, liveVar: "true" },
      { apply: true, dryRun: true, liveVar: "true" },
    ];

    for (const scenario of scenarios) {
      const calls = [];
      const fetchImpl = async (url, init) => {
        calls.push({ url, method: init?.method });
        if (url.endsWith("/rpc/inactive_accounts_to_notify")) {
          return jsonResponse([
            {
              user_id: USER_1,
              email: "uno@example.test",
              last_activity_at: "2024-12-15T00:00:00Z",
            },
          ]);
        }
        if (url.endsWith("/rpc/inactive_accounts_to_delete")) {
          return jsonResponse([
            {
              user_id: USER_2,
              last_activity_at: "2024-11-01T00:00:00Z",
              notice_sent_at: "2026-11-01T00:00:00Z",
            },
          ]);
        }
        throw new Error(`Unexpected request in dry-run: ${init?.method} ${url}`);
      };

      const summary = await runInactiveAccountsCleanup({
        apply: scenario.apply,
        dryRun: scenario.dryRun,
        env: {
          SUPABASE_URL: BASE_ENV.SUPABASE_URL,
          SUPABASE_SERVICE_ROLE_KEY: BASE_ENV.SUPABASE_SERVICE_ROLE_KEY,
          INACTIVE_CLEANUP_LIVE: scenario.liveVar,
        },
        fetchImpl,
      });

      assert.deepEqual(summary, {
        mode: "dry-run",
        maxBatch: DEFAULT_MAX_BATCH,
        toNotify: 1,
        notified: 0,
        notifyFailed: 0,
        toDelete: 1,
        deleted: 0,
        deleteFailed: 0,
      });
      assert.equal(calls.length, 2);
    }
  });

  it("sends notices, marks sent only on Resend 2xx, deletes eligible users, and logs zero PII", async () => {
    const calls = [];
    const fetchImpl = async (url, init) => {
      const parsedBody = init?.body ? JSON.parse(init.body) : null;
      calls.push({ url, method: init?.method, headers: init?.headers, body: parsedBody });

      if (url === "https://project.supabase.co/rest/v1/rpc/inactive_accounts_to_notify") {
        return jsonResponse([
          { user_id: USER_1, email: "ok@example.test", last_activity_at: "2024-12-20T00:00:00Z" },
          {
            user_id: USER_2,
            email: "fail-resend@example.test",
            last_activity_at: "2024-12-19T00:00:00Z",
          },
        ]);
      }
      if (url === "https://project.supabase.co/rest/v1/rpc/inactive_accounts_to_delete") {
        return jsonResponse([
          {
            user_id: USER_3,
            last_activity_at: "2024-11-01T00:00:00Z",
            notice_sent_at: "2026-11-01T00:00:00Z",
          },
          {
            user_id: USER_4,
            last_activity_at: "2024-10-15T00:00:00Z",
            notice_sent_at: "2026-10-20T00:00:00Z",
          },
        ]);
      }
      if (url === DEFAULT_RESEND_API_URL) {
        if (parsedBody.to[0] === "ok@example.test") {
          return jsonResponse({ id: "email-1" }, 200);
        }
        return jsonResponse({ message: "rate limited" }, 429);
      }
      if (url === "https://project.supabase.co/rest/v1/rpc/mark_inactive_notice_sent") {
        return jsonResponse({}, 204);
      }
      if (url === `https://project.supabase.co/auth/v1/admin/users/${USER_3}`) {
        return jsonResponse({}, 200);
      }
      if (url === `https://project.supabase.co/auth/v1/admin/users/${USER_4}`) {
        return jsonResponse({ message: "upstream error" }, 500);
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const summary = await runInactiveAccountsCleanup({
      apply: true,
      env: { ...BASE_ENV, INACTIVE_CLEANUP_LIVE: "true" },
      fetchImpl,
      now: "2026-12-04T07:00:00Z",
    });

    assert.deepEqual(summary, {
      mode: "live",
      maxBatch: DEFAULT_MAX_BATCH,
      toNotify: 2,
      notified: 1,
      notifyFailed: 1,
      toDelete: 2,
      deleted: 1,
      deleteFailed: 1,
    });

    const markCalls = calls.filter((c) => c.url.endsWith("/rpc/mark_inactive_notice_sent"));
    assert.equal(markCalls.length, 1);
    assert.deepEqual(markCalls[0].body, {
      p_user_id: USER_1,
      p_sent_at: "2026-12-04T07:00:00Z",
    });

    const deleteCalls = calls.filter((c) => c.method === "DELETE");
    assert.equal(deleteCalls.length, 2);
    assert.equal(deleteCalls[0].headers.apikey, BASE_ENV.SUPABASE_SERVICE_ROLE_KEY);
    assert.equal(
      deleteCalls[0].headers.Authorization,
      `Bearer ${BASE_ENV.SUPABASE_SERVICE_ROLE_KEY}`,
    );

    const logLine = formatSummary(summary);
    for (const sensitive of [
      "ok@example.test",
      "fail-resend@example.test",
      USER_1,
      USER_2,
      USER_3,
      USER_4,
      BASE_ENV.SUPABASE_SERVICE_ROLE_KEY,
      BASE_ENV.RESEND_API_KEY,
    ]) {
      assert.equal(logLine.includes(sensitive), false, `log line must not expose ${sensitive}`);
    }
  });

  it("caps both notifications and deletions at maxBatch and skips invalid user IDs", async () => {
    const sentTo = [];
    const deletedIds = [];

    const fetchImpl = async (url, init) => {
      if (url.endsWith("/rpc/inactive_accounts_to_notify")) {
        return jsonResponse([
          { user_id: USER_1, email: "a@example.test" },
          { user_id: USER_2, email: "b@example.test" },
          { user_id: USER_3, email: "c@example.test" },
        ]);
      }
      if (url.endsWith("/rpc/inactive_accounts_to_delete")) {
        return jsonResponse([{ user_id: "not-a-uuid" }, { user_id: USER_4 }, { user_id: USER_5 }]);
      }
      if (url === DEFAULT_RESEND_API_URL) {
        sentTo.push(JSON.parse(init.body).to[0]);
        return jsonResponse({ id: "ok" }, 200);
      }
      if (url.endsWith("/rpc/mark_inactive_notice_sent")) {
        return jsonResponse({}, 204);
      }
      if (init?.method === "DELETE") {
        deletedIds.push(url.split("/").pop());
        return jsonResponse({}, 200);
      }
      throw new Error(`Unexpected call: ${url}`);
    };

    const summary = await runInactiveAccountsCleanup({
      apply: true,
      maxBatch: 2,
      env: { ...BASE_ENV, INACTIVE_CLEANUP_LIVE: "true" },
      fetchImpl,
    });

    assert.deepEqual(sentTo, ["a@example.test", "b@example.test"]);
    assert.deepEqual(deletedIds, [USER_4]);
    assert.deepEqual(summary, {
      mode: "live",
      maxBatch: 2,
      toNotify: 3,
      notified: 2,
      notifyFailed: 0,
      toDelete: 3,
      deleted: 1,
      deleteFailed: 1,
    });
  });

  it("requires Resend configuration in live mode", async () => {
    await assert.rejects(
      () =>
        runInactiveAccountsCleanup({
          apply: true,
          env: {
            SUPABASE_URL: BASE_ENV.SUPABASE_URL,
            SUPABASE_SERVICE_ROLE_KEY: BASE_ENV.SUPABASE_SERVICE_ROLE_KEY,
            INACTIVE_CLEANUP_LIVE: "true",
          },
          fetchImpl: async () => jsonResponse([]),
        }),
      /RESEND_API_KEY/,
    );
  });
});
