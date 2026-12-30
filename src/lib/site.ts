/** Site-wide constants. The site name is Path (chosen 2026-11-27); domain pathcareers.app. */
export const SITE = {
  name: "Path",
  locale: "es",
  description: "La guía abierta y gratuita para empezar tu carrera profesional en España.",
  minAge: 16,
  /** Canonical origin, no trailing slash. NEXT_PUBLIC_SITE_URL overrides it (e.g. a staging host). */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://pathcareers.app").replace(/\/$/, ""),
} as const;

const LOCAL_DEV_HOSTS = new Set(["localhost", "127.0.0.1"]);

function isAllowedProtocol(url: URL, allowLocalHttp: boolean): boolean {
  if (url.protocol === "https:") return true;
  return allowLocalHttp && url.protocol === "http:" && LOCAL_DEV_HOSTS.has(url.hostname);
}

function configuredAuthOrigins(): Set<string> {
  const allowed = new Set<string>();

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    try {
      const candidate = /^https?:\/\//i.test(vercelUrl) ? vercelUrl : `https://${vercelUrl}`;
      const parsed = new URL(candidate);
      if (parsed.protocol === "https:") {
        allowed.add(parsed.origin);
      }
    } catch {
      // Ignore malformed VERCEL_URL.
    }
  }

  const rawList = process.env.ALLOWED_AUTH_ORIGINS;
  if (rawList) {
    for (const entry of rawList.split(",")) {
      const trimmed = entry.trim();
      if (!trimmed) continue;
      try {
        const parsed = new URL(trimmed);
        if (isAllowedProtocol(parsed, true)) {
          allowed.add(parsed.origin);
        }
      } catch {
        // Ignore malformed entries in ALLOWED_AUTH_ORIGINS.
      }
    }
  }

  return allowed;
}

/**
 * Origin for links that leave the site and come back (the magic-link callback). Only an explicit
 * set of trusted origins is accepted:
 * - the canonical domain (`SITE.url`) and its `www.` alias (both normalized to `SITE.url`),
 * - explicitly configured preview/auth origins (`VERCEL_URL` and `ALLOWED_AUTH_ORIGINS`),
 * - `localhost` / `127.0.0.1` (`http:` or `https:`) when `NODE_ENV !== "production"`.
 * Every other origin or disallowed scheme fails closed to `SITE.url`.
 */
export function authOrigin(requestOrigin: string): string {
  try {
    const parsed = new URL(requestOrigin);
    const canonical = new URL(SITE.url);

    if (
      parsed.protocol === "https:" &&
      parsed.port === canonical.port &&
      (parsed.hostname === canonical.hostname || parsed.hostname === `www.${canonical.hostname}`)
    ) {
      return SITE.url;
    }

    const isNonProd = process.env.NODE_ENV !== "production";
    if (isNonProd && LOCAL_DEV_HOSTS.has(parsed.hostname) && isAllowedProtocol(parsed, true)) {
      return parsed.origin;
    }

    if (isAllowedProtocol(parsed, true) && configuredAuthOrigins().has(parsed.origin)) {
      return parsed.origin;
    }

    return SITE.url;
  } catch {
    return SITE.url;
  }
}
