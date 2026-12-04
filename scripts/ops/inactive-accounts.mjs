#!/usr/bin/env node
/**
 * E26: GDPR 24-month inactive-account retention cleanup.
 *
 * Dry-run by default. Real 30-day advance notice emails and account deletions execute ONLY when
 * BOTH `--apply` is passed AND `INACTIVE_CLEANUP_LIVE=true` is set (and `--dry-run` is not set).
 *
 * Logs aggregate counts and execution mode only: never emails, user IDs, or secrets.
 *
 * Usage:
 *   node scripts/ops/inactive-accounts.mjs [--dry-run] [--max-batch 50]
 *   INACTIVE_CLEANUP_LIVE=true node scripts/ops/inactive-accounts.mjs --apply [--max-batch 50]
 */

import path from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULT_MAX_BATCH = 50;
export const DEFAULT_SITE_URL = "https://pathcareers.app";
export const DEFAULT_RESEND_API_URL = "https://api.resend.com/emails";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Validate a canonical UUID string.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isUuid(value) {
  return typeof value === "string" && UUID_RE.test(value.trim());
}

/**
 * Normalize a Supabase project URL by stripping trailing slashes and optional `/rest/v1`.
 * @param {string} rawUrl
 * @returns {string}
 */
export function normalizeSupabaseUrl(rawUrl) {
  const trimmed = String(rawUrl ?? "")
    .trim()
    .replace(/\/+$/, "");
  if (!trimmed) {
    throw new Error("Missing SUPABASE_URL.");
  }
  const withoutRest = trimmed.endsWith("/rest/v1")
    ? trimmed.slice(0, -"/rest/v1".length).replace(/\/+$/, "")
    : trimmed;
  let parsed;
  try {
    parsed = new URL(withoutRest);
  } catch {
    throw new Error("Invalid SUPABASE_URL.");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("SUPABASE_URL must use http or https.");
  }
  return withoutRest;
}

/**
 * Normalize public site origin used inside Spanish email links.
 * @param {string | undefined} rawSiteUrl
 * @returns {string}
 */
function normalizeSiteUrl(rawSiteUrl) {
  const candidate = String(rawSiteUrl ?? "")
    .trim()
    .replace(/\/+$/, "");
  if (!candidate) {
    return DEFAULT_SITE_URL;
  }
  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error("Invalid SITE_URL.");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("SITE_URL must use https.");
  }
  return parsed.origin;
}

/**
 * Parse CLI arguments for inactive-accounts.mjs.
 * @param {string[]} argv
 * @returns {{ apply: boolean, dryRun: boolean, maxBatch: number }}
 */
export function parseArgs(argv) {
  let apply = false;
  let dryRun = false;
  let maxBatch = DEFAULT_MAX_BATCH;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--apply") {
      apply = true;
      continue;
    }
    if (arg === "--dry-run") {
      dryRun = true;
      continue;
    }
    if (arg === "--max-batch") {
      const next = argv[i + 1];
      if (!next || !/^\d+$/.test(next)) {
        throw new Error("--max-batch requires a positive integer.");
      }
      maxBatch = Number.parseInt(next, 10);
      i += 1;
      continue;
    }
    if (arg.startsWith("--max-batch=")) {
      const rawValue = arg.slice("--max-batch=".length);
      if (!/^\d+$/.test(rawValue)) {
        throw new Error("--max-batch requires a positive integer.");
      }
      maxBatch = Number.parseInt(rawValue, 10);
      continue;
    }
    throw new Error(`Unknown argument: ${arg}`);
  }

  if (!Number.isInteger(maxBatch) || maxBatch < 1) {
    throw new Error("--max-batch must be an integer >= 1.");
  }

  return { apply, dryRun, maxBatch };
}

/**
 * Build the Spanish 30-day advance inactivity notice email.
 * Uses direct "tú" copy, zero hype, zero em dashes, and zero middle dots.
 * @param {{ siteUrl?: string }} [options]
 * @returns {{ subject: string, text: string, html: string }}
 */
export function buildNoticeEmail({ siteUrl } = {}) {
  const origin = normalizeSiteUrl(siteUrl);
  const loginUrl = `${origin}/entrar`;
  const privacyUrl = `${origin}/legal/privacidad`;

  const subject = "Aviso: tu cuenta de Path se eliminará en 30 días por inactividad";

  const text = [
    "Hola,",
    "",
    "Hace casi 24 meses que no inicias sesión en tu cuenta de Path.",
    "",
    "Según nuestra política de privacidad, eliminamos automáticamente las cuentas que permanecen inactivas durante 24 meses seguidos para conservar solo los datos necesarios.",
    "",
    "Si quieres mantener tu cuenta activa, entra en Path en los próximos 30 días desde este enlace:",
    loginUrl,
    "",
    "Si prefieres no seguir usándola, no tienes que hacer nada. Pasados 30 días borraremos tu cuenta y todos los datos asociados de forma permanente.",
    "",
    "Puedes consultar los detalles en nuestra política de privacidad:",
    privacyUrl,
    "",
    "Un saludo,",
    "Path",
  ].join("\n");

  const html = [
    "<!doctype html>",
    '<html lang="es">',
    '  <body style="font-family: system-ui, -apple-system, sans-serif; color: #1f2937; line-height: 1.6; max-width: 560px; margin: 0 auto; padding: 24px;">',
    "    <p>Hola,</p>",
    "    <p>Hace casi 24 meses que no inicias sesión en tu cuenta de Path.</p>",
    "    <p>Según nuestra política de privacidad, eliminamos automáticamente las cuentas que permanecen inactivas durante 24 meses seguidos para conservar solo los datos necesarios.</p>",
    "    <p>Si quieres mantener tu cuenta activa, entra en Path en los próximos 30 días:</p>",
    `    <p><a href="${loginUrl}">Entrar en Path</a></p>`,
    "    <p>Si prefieres no seguir usándola, no tienes que hacer nada. Pasados 30 días borraremos tu cuenta y todos los datos asociados de forma permanente.</p>",
    `    <p>Puedes consultar los detalles en nuestra <a href="${privacyUrl}">política de privacidad</a>.</p>`,
    "    <p>Un saludo,<br />Path</p>",
    "  </body>",
    "</html>",
  ].join("\n");

  return { subject, text, html };
}

/**
 * Format aggregate cleanup summary as a single JSON line with counts only (zero PII).
 * @param {{
 *   mode: "dry-run" | "live",
 *   maxBatch: number,
 *   toNotify: number,
 *   notified: number,
 *   notifyFailed: number,
 *   toDelete: number,
 *   deleted: number,
 *   deleteFailed: number,
 * }} summary
 * @returns {string}
 */
export function formatSummary(summary) {
  return JSON.stringify({
    mode: summary.mode,
    maxBatch: summary.maxBatch,
    toNotify: summary.toNotify,
    notified: summary.notified,
    notifyFailed: summary.notifyFailed,
    toDelete: summary.toDelete,
    deleted: summary.deleted,
    deleteFailed: summary.deleteFailed,
  });
}

/**
 * Call a PostgREST RPC returning a JSON array.
 * @param {typeof fetch} fetchImpl
 * @param {string} url
 * @param {Record<string, string>} headers
 * @param {Record<string, unknown>} payload
 * @param {string} rpcName
 * @returns {Promise<Array<Record<string, unknown>>>}
 */
async function callRpcList(fetchImpl, url, headers, payload, rpcName) {
  const response = await fetchImpl(url, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  if (!response?.ok) {
    const status = response?.status ?? "unknown";
    throw new Error(`RPC ${rpcName} failed (HTTP ${status}).`);
  }
  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error(`RPC ${rpcName} returned a non-array payload.`);
  }
  return data;
}

/**
 * Run the two-stage GDPR inactive-account cleanup (notify at 23m, delete at 24m + 30d grace).
 * @param {{
 *   apply?: boolean,
 *   dryRun?: boolean,
 *   maxBatch?: number,
 *   env?: Record<string, string | undefined>,
 *   fetchImpl?: typeof fetch,
 *   now?: string,
 *   resendApiUrl?: string,
 * }} [options]
 */
export async function runInactiveAccountsCleanup({
  apply = false,
  dryRun = false,
  maxBatch = DEFAULT_MAX_BATCH,
  env = process.env,
  fetchImpl = globalThis.fetch,
  now,
  resendApiUrl = DEFAULT_RESEND_API_URL,
} = {}) {
  if (!Number.isInteger(maxBatch) || maxBatch < 1) {
    throw new Error("maxBatch must be an integer >= 1.");
  }
  if (typeof fetchImpl !== "function") {
    throw new Error("A fetch implementation is required.");
  }

  const isLive = Boolean(apply) && !Boolean(dryRun) && env?.INACTIVE_CLEANUP_LIVE === "true";
  const mode = isLive ? "live" : "dry-run";

  const projectRoot = normalizeSupabaseUrl(env?.SUPABASE_URL ?? "");
  const serviceRoleKey = String(env?.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  if (!serviceRoleKey) {
    throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY.");
  }

  const resendApiKey = String(env?.RESEND_API_KEY ?? "").trim();
  const resendFrom = String(env?.RESEND_FROM ?? "").trim();
  if (isLive) {
    if (!resendApiKey) {
      throw new Error("Missing RESEND_API_KEY for live mode.");
    }
    if (!resendFrom) {
      throw new Error("Missing RESEND_FROM for live mode.");
    }
  }

  const supabaseHeaders = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  const rpcPayload = now ? { p_now: now } : {};
  const toNotifyRows = await callRpcList(
    fetchImpl,
    `${projectRoot}/rest/v1/rpc/inactive_accounts_to_notify`,
    supabaseHeaders,
    rpcPayload,
    "inactive_accounts_to_notify",
  );
  const toDeleteRows = await callRpcList(
    fetchImpl,
    `${projectRoot}/rest/v1/rpc/inactive_accounts_to_delete`,
    supabaseHeaders,
    rpcPayload,
    "inactive_accounts_to_delete",
  );

  const summary = {
    mode,
    maxBatch,
    toNotify: toNotifyRows.length,
    notified: 0,
    notifyFailed: 0,
    toDelete: toDeleteRows.length,
    deleted: 0,
    deleteFailed: 0,
  };

  if (!isLive) {
    return summary;
  }

  const noticeEmail = buildNoticeEmail({ siteUrl: env?.SITE_URL });

  for (const row of toNotifyRows.slice(0, maxBatch)) {
    const userId = typeof row?.user_id === "string" ? row.user_id.trim() : "";
    const email = typeof row?.email === "string" ? row.email.trim() : "";
    if (!isUuid(userId) || !email) {
      summary.notifyFailed += 1;
      continue;
    }

    let emailSent = false;
    try {
      const resendResponse = await fetchImpl(resendApiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [email],
          subject: noticeEmail.subject,
          text: noticeEmail.text,
          html: noticeEmail.html,
        }),
      });
      emailSent = Boolean(resendResponse?.ok);
    } catch {
      emailSent = false;
    }

    if (!emailSent) {
      summary.notifyFailed += 1;
      continue;
    }

    try {
      const markPayload = now ? { p_user_id: userId, p_sent_at: now } : { p_user_id: userId };
      const markResponse = await fetchImpl(`${projectRoot}/rest/v1/rpc/mark_inactive_notice_sent`, {
        method: "POST",
        headers: {
          ...supabaseHeaders,
          Prefer: "return=minimal",
        },
        body: JSON.stringify(markPayload),
      });
      if (markResponse?.ok) {
        summary.notified += 1;
      } else {
        summary.notifyFailed += 1;
      }
    } catch {
      summary.notifyFailed += 1;
    }
  }

  for (const row of toDeleteRows.slice(0, maxBatch)) {
    const userId = typeof row?.user_id === "string" ? row.user_id.trim() : "";
    if (!isUuid(userId)) {
      summary.deleteFailed += 1;
      continue;
    }

    try {
      const deleteResponse = await fetchImpl(
        `${projectRoot}/auth/v1/admin/users/${encodeURIComponent(userId)}`,
        {
          method: "DELETE",
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
        },
      );
      if (deleteResponse?.ok) {
        summary.deleted += 1;
      } else {
        summary.deleteFailed += 1;
      }
    } catch {
      summary.deleteFailed += 1;
    }
  }

  return summary;
}

async function runCli() {
  const options = parseArgs(process.argv.slice(2));
  const summary = await runInactiveAccountsCleanup({
    ...options,
    env: process.env,
  });
  console.log(formatSummary(summary));
  if (summary.notifyFailed > 0 || summary.deleteFailed > 0) {
    process.exitCode = 1;
  }
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  runCli().catch((error) => {
    const message = error instanceof Error ? error.message : "Unexpected error";
    console.error(`inactive-accounts failed: ${message}`);
    process.exit(1);
  });
}
