import { isValidUuid } from "@/lib/admin/validation";
import { isCommunityFlagEnabled } from "@/lib/community/flags";
import { validateAnswerInput } from "@/lib/community/validation";
import { createClient } from "@/lib/supabase/server";
import { failure, readJsonObject, success } from "@/lib/http/json";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return failure(400, "Identificador de pregunta no válido.");
  }

  const supabase = await createClient();
  if (!supabase) {
    return failure(503, "Las respuestas de comunidad todavía no están activadas.");
  }

  const enabled = await isCommunityFlagEnabled("community_questions");
  if (!enabled) {
    return failure(503, "Las respuestas de comunidad todavía no están activadas.");
  }

  const { data, error } = await supabase
    .from("community_answers")
    .select("id, question_id, body, created_at")
    .eq("question_id", id)
    .eq("status", "visible")
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    return failure(500, "No pudimos cargar las respuestas ahora mismo.");
  }

  return success({ answers: data ?? [] });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return failure(400, "Identificador de pregunta no válido.");
  }

  const supabase = await createClient();
  if (!supabase) {
    return failure(503, "Las respuestas de comunidad todavía no están activadas.");
  }

  const [enabled, { data: userData }] = await Promise.all([
    isCommunityFlagEnabled("community_questions"),
    supabase.auth.getUser(),
  ]);
  if (!enabled) {
    return failure(503, "Las respuestas de comunidad todavía no están activadas.");
  }

  if (!userData.user) {
    return failure(401, "Inicia sesión para responder (solo mayores de 18).");
  }

  const read = await readJsonObject(request);
  if (!read.ok) return read.response;

  const validation = validateAnswerInput(read.body);
  if (!validation.ok) {
    return failure(400, validation.error, { fieldErrors: validation.fieldErrors });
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
      return failure(
        403,
        "Responder en comunidad requiere tener 18 años y haberlo declarado en tu cuenta.",
      );
    }
    return failure(500, "No pudimos guardar tu respuesta ahora mismo.");
  }

  return success({ answer: data }, 201);
}
