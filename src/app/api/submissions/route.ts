import { createClient } from "@/lib/supabase/server";
import { validateSubmissionInput } from "@/lib/admin/validation";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

/**
 * Public intake endpoint for clubs, events, corrections, company profile suggestions, and
 * sponsorship enquiries (E21). Uses the anon key + `submit_public_submission` RPC (zero
 * service_role in the web app).
 */
export async function POST(request: Request) {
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

  // Honeypot: bots filling hidden `website` get a silent 202 without writing to the database.
  if (typeof payload.website === "string" && payload.website.trim().length > 0) {
    return Response.json({ ok: true, id: null }, { status: 202, headers: NO_STORE });
  }

  const validation = validateSubmissionInput(payload);
  if (!validation.ok) {
    return Response.json(
      { ok: false, error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400, headers: NO_STORE },
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    return Response.json(
      {
        ok: false,
        error: "La bandeja de envíos no está disponible en este entorno.",
      },
      { status: 503, headers: NO_STORE },
    );
  }

  const { data, error } = await supabase.rpc("submit_public_submission", {
    p_kind: validation.value.kind,
    p_title: validation.value.title,
    p_details: validation.value.details,
    p_organization: validation.value.organization,
    p_industry_slug: validation.value.industrySlug,
    p_url: validation.value.url,
    p_contact_email: validation.value.contactEmail,
  });

  if (error) {
    if (error.code === "54000") {
      return Response.json(
        {
          ok: false,
          error: "Hemos recibido demasiados envíos en la última hora. Inténtalo más tarde.",
        },
        { status: 429, headers: NO_STORE },
      );
    }
    return Response.json(
      { ok: false, error: "No pudimos registrar tu envío ahora mismo. Inténtalo más tarde." },
      { status: 500, headers: NO_STORE },
    );
  }

  return Response.json({ ok: true, id: data }, { status: 201, headers: NO_STORE });
}
