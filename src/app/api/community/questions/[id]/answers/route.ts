import { isValidUuid } from "@/lib/admin/validation";
import { isCommunityFlagEnabled } from "@/lib/community/flags";
import { validateAnswerInput } from "@/lib/community/validation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return Response.json(
      { ok: false, error: "Identificador de pregunta no válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const supabase = await createClient();
  const enabled = await isCommunityFlagEnabled(supabase, "community_questions");
  if (!enabled || !supabase) {
    return Response.json(
      { ok: false, error: "Las respuestas de comunidad todavía no están activadas." },
      { status: 503, headers: NO_STORE },
    );
  }

  const { data, error } = await supabase
    .from("community_answers")
    .select("id, question_id, body, created_at")
    .eq("question_id", id)
    .eq("status", "visible")
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    return Response.json(
      { ok: false, error: "No pudimos cargar las respuestas ahora mismo." },
      { status: 500, headers: NO_STORE },
    );
  }

  return Response.json({ ok: true, answers: data ?? [] }, { status: 200, headers: NO_STORE });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return Response.json(
      { ok: false, error: "Identificador de pregunta no válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const supabase = await createClient();
  const enabled = await isCommunityFlagEnabled(supabase, "community_questions");
  if (!enabled || !supabase) {
    return Response.json(
      { ok: false, error: "Las respuestas de comunidad todavía no están activadas." },
      { status: 503, headers: NO_STORE },
    );
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return Response.json(
      { ok: false, error: "Inicia sesión para responder (solo mayores de 18)." },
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

  const validation = validateAnswerInput(body as Record<string, unknown>);
  if (!validation.ok) {
    return Response.json(
      { ok: false, error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400, headers: NO_STORE },
    );
  }

  const { data, error } = await supabase
    .from("community_answers")
    .insert({
      question_id: id,
      author_id: userData.user.id,
      body: validation.value.body,
    })
    .select("id, question_id, created_at")
    .single();

  if (error) {
    if (error.code === "42501") {
      return Response.json(
        {
          ok: false,
          error: "Responder en comunidad requiere tener 18 años y haberlo declarado en tu cuenta.",
        },
        { status: 403, headers: NO_STORE },
      );
    }
    return Response.json(
      { ok: false, error: "No pudimos guardar tu respuesta ahora mismo." },
      { status: 500, headers: NO_STORE },
    );
  }

  return Response.json({ ok: true, answer: data }, { status: 201, headers: NO_STORE });
}
