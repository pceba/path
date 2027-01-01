import { SITE } from "@/lib/site";

/**
 * JSON answers for the route handlers under `src/app/api/`. Nothing they return may be cached or
 * leak the URL to another site, so the headers live here and not in each route.
 */
const PRIVATE_HEADERS = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

export interface ReadJsonOptions {
  /** Require a same-origin `Origin` (or `Referer`) header. Defaults to `true`. */
  requireOrigin?: boolean;
}

export function success(body: Record<string, unknown>, status = 200): Response {
  return Response.json({ ok: true, ...body }, { status, headers: PRIVATE_HEADERS });
}

export function failure(
  status: number,
  error: string,
  extra: Record<string, unknown> = {},
): Response {
  return Response.json({ ok: false, error, ...extra }, { status, headers: PRIVATE_HEADERS });
}

function firstHeaderValue(value: string | null): string | null {
  if (!value) return null;
  const first = value.split(",", 1)[0]?.trim();
  return first ? first : null;
}

function parseUrlOrigin(raw: string | null, { allowPath }: { allowPath: boolean }): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed === "null") return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (parsed.origin === "null") return null;
    if (!allowPath) {
      if (
        parsed.pathname !== "/" ||
        parsed.search ||
        parsed.hash ||
        parsed.username ||
        parsed.password ||
        trimmed.endsWith("/")
      ) {
        return null;
      }
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

function parseHostOrigin(hostValue: string | null, proto: string): string | null {
  const host = firstHeaderValue(hostValue);
  if (!host || /[\s/@?#\\]/.test(host)) return null;
  return parseUrlOrigin(`${proto}://${host}`, { allowPath: false });
}

function getAllowedOrigins(request: Request): Set<string> {
  const allowed = new Set<string>();

  const siteOrigin = parseUrlOrigin(SITE.url, { allowPath: false });
  if (siteOrigin) allowed.add(siteOrigin);

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    const normalized = /^https?:\/\//i.test(vercelUrl) ? vercelUrl : `https://${vercelUrl}`;
    const vercelOrigin = parseUrlOrigin(normalized, { allowPath: false });
    if (vercelOrigin) allowed.add(vercelOrigin);
  }

  let urlProto = "https";
  let requestUrlOrigin: string | null = null;
  try {
    const parsedUrl = new URL(request.url);
    if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
      urlProto = parsedUrl.protocol.slice(0, -1);
      if (parsedUrl.origin !== "null") requestUrlOrigin = parsedUrl.origin;
    }
  } catch {
    // Ignore unparseable request URLs and rely on SITE.url / Host headers.
  }

  const rawForwardedProto = firstHeaderValue(
    request.headers.get("x-forwarded-proto"),
  )?.toLowerCase();
  const effectiveProto =
    rawForwardedProto === "http" || rawForwardedProto === "https" ? rawForwardedProto : urlProto;

  const forwardedHostOrigin = parseHostOrigin(
    request.headers.get("x-forwarded-host"),
    effectiveProto,
  );
  const hostOrigin = parseHostOrigin(request.headers.get("host"), effectiveProto);

  if (forwardedHostOrigin) {
    allowed.add(forwardedHostOrigin);
  } else if (hostOrigin) {
    allowed.add(hostOrigin);
  } else if (requestUrlOrigin) {
    allowed.add(requestUrlOrigin);
  }

  return allowed;
}

/**
 * Defense-in-depth CSRF and media-type guard for mutating JSON route handlers.
 * Rejects cross-origin / sibling-subdomain requests with 403 and non-JSON media types with 415.
 */
export function validateJsonRequest(
  request: Request,
  options: ReadJsonOptions = {},
): Response | null {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite !== null && secFetchSite.trim().toLowerCase() !== "same-origin") {
    return failure(403, "Origen de solicitud no permitido.");
  }

  const requireOrigin = options.requireOrigin ?? true;
  const originHeader = request.headers.get("origin");
  const refererHeader = request.headers.get("referer");

  if (originHeader !== null) {
    const origin = parseUrlOrigin(originHeader, { allowPath: false });
    if (!origin || !getAllowedOrigins(request).has(origin)) {
      return failure(403, "Origen de solicitud no permitido.");
    }
  } else if (refererHeader !== null) {
    const refererOrigin = parseUrlOrigin(refererHeader, { allowPath: true });
    if (!refererOrigin || !getAllowedOrigins(request).has(refererOrigin)) {
      return failure(403, "Origen de solicitud no permitido.");
    }
  } else if (requireOrigin) {
    return failure(403, "Origen de solicitud no permitido.");
  }

  const contentType = request.headers.get("content-type") ?? "";
  const mediaType = contentType.split(";", 1)[0]?.trim().toLowerCase() ?? "";
  if (mediaType !== "application/json") {
    return failure(415, "La solicitud debe usar Content-Type: application/json.");
  }

  return null;
}

/** The request body as an object, or the 403/415/400 to return when the request is invalid. */
export async function readJsonObject(
  request: Request,
  options: ReadJsonOptions = {},
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; response: Response }> {
  const guardResponse = validateJsonRequest(request, options);
  if (guardResponse) {
    return { ok: false, response: guardResponse };
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false, response: failure(400, "La solicitud no tiene un formato JSON válido.") };
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, response: failure(400, "La solicitud no tiene un formato válido.") };
  }
  return { ok: true, body: body as Record<string, unknown> };
}
