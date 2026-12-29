import { isNewsletterEnabled, validateNewsletterInput } from "@/lib/newsletter/validation";
import { failure, readJsonObject } from "@/lib/http/json";

export const dynamic = "force-dynamic";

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
    return failure(
      503,
      "Path Semanal todavía no está abierto. Se activará con el lanzamiento de 2027.",
    );
  }

  const read = await readJsonObject(request);
  if (!read.ok) return read.response;

  const payload = read.body;
  const validation = validateNewsletterInput({
    email: payload.email,
    industries: payload.industries,
    acceptedPrivacy: payload.acceptedPrivacy,
  });

  if (!validation.ok) {
    return failure(400, validation.error, { fieldErrors: validation.fieldErrors });
  }

  // Phase C: hand off validated requests to the Resend confirmation-email worker
  // (server-side rate limiting + service_role RPC call) rather than using the public
  // anon key or returning a false 202 before confirmation emails can be sent.
  return failure(
    503,
    "El envío de correos de confirmación de Path Semanal todavía no está configurado en este entorno. Se activará con el lanzamiento de 2027.",
  );
}
