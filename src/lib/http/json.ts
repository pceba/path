/**
 * JSON answers for the route handlers under `src/app/api/`. Nothing they return may be cached or
 * leak the URL to another site, so the headers live here and not in each route.
 */
const PRIVATE_HEADERS = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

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

/** The request body as an object, or the 400 to return when it is not one. */
export async function readJsonObject(
  request: Request,
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; response: Response }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false, response: failure(400, "La solicitud no tiene un formato JSON válido.") };
  }
  if (!body || typeof body !== "object") {
    return { ok: false, response: failure(400, "La solicitud no tiene un formato válido.") };
  }
  return { ok: true, body: body as Record<string, unknown> };
}
