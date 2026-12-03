import { isNewsletterEnabled, validateNewsletterInput } from "@/lib/newsletter/validation";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

/**
 * Subscribe to Path Semanal (double opt-in).
 *
 * `public.subscribe_newsletter` is restricted to `service_role` and Path keeps no
 * service-role key in the web app. Confirmation-email delivery via Resend and
 * server-side rate limiting belong to the Phase C newsletter worker, so this route
 * validates payloads and returns 503 honestly until Phase C delivery is wired up.
 */
export async function POST(request: Request) {
  if (!isNewsletterEnabled()) {
    return Response.json(
      {
        ok: false,
        error: "Path Semanal todavía no está abierto. Se activará con el lanzamiento de 2027.",
      },
      { status: 503, headers: NO_STORE },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "La solicitud no tiene un formato JSON válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  if (!body || typeof body !== "object") {
    return Response.json(
      { ok: false, error: "La solicitud no tiene un formato válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const payload = body as Record<string, unknown>;
  const validation = validateNewsletterInput({
    email: payload.email,
    industries: payload.industries,
    acceptedPrivacy: payload.acceptedPrivacy,
  });

  if (!validation.ok) {
    return Response.json(
      {
        ok: false,
        error: validation.error,
        fieldErrors: validation.fieldErrors,
      },
      { status: 400, headers: NO_STORE },
    );
  }

  // Phase C: hand off validated requests to the Resend confirmation-email worker
  // (server-side rate limiting + service_role RPC call) rather than using the public
  // anon key or returning a false 202 before confirmation emails can be sent.
  return Response.json(
    {
      ok: false,
      error:
        "El envío de correos de confirmación de Path Semanal todavía no está configurado en este entorno. Se activará con el lanzamiento de 2027.",
    },
    { status: 503, headers: NO_STORE },
  );
}
