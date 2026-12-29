import { createClient } from "@/lib/supabase/server";
import { validateSubmissionInput } from "@/lib/admin/validation";
import { failure, readJsonObject, success } from "@/lib/http/json";

export const dynamic = "force-dynamic";

/**
 * Public intake endpoint for clubs, events, corrections, company profile suggestions, and
 * sponsorship enquiries (E21). Uses the anon key + `submit_public_submission` RPC (zero
 * service_role in the web app).
 */
export async function POST(request: Request) {
  const read = await readJsonObject(request);
  if (!read.ok) return read.response;

  const payload = read.body;

  // Honeypot: bots filling hidden `website` get a silent 202 without writing to the database.
  if (typeof payload.website === "string" && payload.website.trim().length > 0) {
    return success({ id: null }, 202);
  }

  const validation = validateSubmissionInput(payload);
  if (!validation.ok) {
    return failure(400, validation.error, { fieldErrors: validation.fieldErrors });
  }

  const supabase = await createClient();
  if (!supabase) {
    return failure(503, "La bandeja de envíos no está disponible en este entorno.");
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
      return failure(
        429,
        "Hemos recibido demasiados envíos en la última hora. Inténtalo más tarde.",
      );
    }
    return failure(500, "No pudimos registrar tu envío ahora mismo. Inténtalo más tarde.");
  }

  return success({ id: data }, 201);
}
