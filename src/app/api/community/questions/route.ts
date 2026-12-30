import { createClient } from "@/lib/supabase/server";
import { isCommunityFlagEnabled } from "@/lib/community/flags";
import { validateQuestionInput } from "@/lib/community/validation";
import { failure, readJsonObject, success } from "@/lib/http/json";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return failure(503, "Las preguntas de comunidad todavía no están activadas.");
  }

  const enabled = await isCommunityFlagEnabled("community_questions");
  if (!enabled) {
    return failure(503, "Las preguntas de comunidad todavía no están activadas.");
  }

  const url = new URL(request.url);
  const industry = url.searchParams.get("industry");

  let query = supabase
    .from("community_questions")
    .select("id, industry_slug, title, body, created_at")
    .eq("status", "visible")
    .order("created_at", { ascending: false })
    .limit(50);

  if (industry) {
    query = query.eq("industry_slug", industry);
  }

  const { data, error } = await query;
  if (error) {
    return failure(500, "No pudimos cargar las preguntas ahora mismo.");
  }

  return success({ questions: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return failure(503, "Las preguntas de comunidad todavía no están activadas.");
  }

  const [enabled, { data: userData }] = await Promise.all([
    isCommunityFlagEnabled("community_questions"),
    supabase.auth.getUser(),
  ]);
  if (!enabled) {
    return failure(503, "Las preguntas de comunidad todavía no están activadas.");
  }

  if (!userData.user) {
    return failure(401, "Inicia sesión para publicar una pregunta (solo mayores de 18).");
  }

  const read = await readJsonObject(request);
  if (!read.ok) return read.response;

  const validation = validateQuestionInput(read.body);
  if (!validation.ok) {
    return failure(400, validation.error, { fieldErrors: validation.fieldErrors });
  }

  const { data, error } = await supabase
    .from("community_questions")
    .insert({
      author_id: userData.user.id,
      industry_slug: validation.value.industrySlug,
      title: validation.value.title,
      body: validation.value.body,
    })
    .select("id, industry_slug, title, created_at")
    .single();

  if (error) {
    if (error.code === "42501") {
      return failure(
        403,
        "Publicar en comunidad requiere tener 18 años y haberlo declarado en tu cuenta.",
      );
    }
    return failure(500, "No pudimos guardar tu pregunta ahora mismo.");
  }

  return success({ question: data }, 201);
}
