import { createClient } from "@/lib/supabase/server";
import { isCommunityFlagEnabled } from "@/lib/community/flags";
import { validateReportInput } from "@/lib/community/validation";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

export async function POST(request: Request) {
  const supabase = await createClient();
  const enabled = await isCommunityFlagEnabled(supabase, "community_questions");
  if (!enabled || !supabase) {
    return Response.json(
      { ok: false, error: "Los avisos de comunidad todavía no están activados." },
      { status: 503, headers: NO_STORE },
    );
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return Response.json(
      { ok: false, error: "Inicia sesión para enviar un aviso de moderación." },
      { status: 401, headers: NO_STORE },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "Formato JSON no válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  if (!body || typeof body !== "object") {
    return Response.json(
      { ok: false, error: "Solicitud no válida." },
      { status: 400, headers: NO_STORE },
    );
  }

  const validation = validateReportInput(body as Record<string, unknown>);
  if (!validation.ok) {
    return Response.json(
      { ok: false, error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400, headers: NO_STORE },
    );
  }

  const { error } = await supabase.from("community_reports").insert({
    reporter_id: userData.user.id,
    target_type: validation.value.targetType,
    target_id: validation.value.targetId,
    category: validation.value.category,
    details: validation.value.details,
  });

  if (error) {
    return Response.json(
      { ok: false, error: "No pudimos registrar tu aviso ahora mismo." },
      { status: 500, headers: NO_STORE },
    );
  }

  return Response.json({ ok: true }, { status: 201, headers: NO_STORE });
}
