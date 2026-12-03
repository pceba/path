import { SAFE_METRIC_KEY_RE } from "./keys";

function resolveMetricsConfig(): { baseUrl: string; anonKey: string } | null {
  const e2eUrl = process.env.E2E_POSTGREST_URL?.trim();
  const rawBaseUrl = e2eUrl || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || (e2eUrl ? "e2e-mock" : "");

  if (!rawBaseUrl || !anonKey) return null;

  const baseUrl = rawBaseUrl.replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  return { baseUrl, anonKey };
}

/**
 * Increments the daily counter for `key` via `public.bump_metric`.
 * Never reads or forwards IP, user-agent, referrer, or cookies, and swallows network errors.
 */
export async function bumpMetric(key: string): Promise<void> {
  if (!SAFE_METRIC_KEY_RE.test(key)) return;

  const config = resolveMetricsConfig();
  if (!config) return;

  const headers: Record<string, string> = {
    "content-type": "application/json",
    apikey: config.anonKey,
  };
  if (!config.anonKey.startsWith("sb_publishable_")) {
    headers.authorization = `Bearer ${config.anonKey}`;
  }

  try {
    await fetch(`${config.baseUrl}/rest/v1/rpc/bump_metric`, {
      method: "POST",
      headers,
      body: JSON.stringify({ p_key: key }),
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
  } catch {
    // Metrics must never break or slow down page delivery.
  }
}
