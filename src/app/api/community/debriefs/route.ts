import { createClient } from "@/lib/supabase/server";
import { isCommunityFlagEnabled } from "@/lib/community/flags";
import { validateDebriefInput } from "@/lib/community/validation";
import { failure, readJsonObject, success } from "@/lib/http/json";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return failure(503, "Los informes agregados de entrevistas todavía no están activados.");
  }

  const enabled = await isCommunityFlagEnabled("interview_debriefs");
  if (!enabled) {
    return failure(503, "Los informes agregados de entrevistas todavía no están activados.");
  }

  const url = new URL(request.url);
  const industry = url.searchParams.get("industry");

  const { data, error } = await supabase.rpc("published_interview_debriefs", {
    p_industry_slug: industry || null,
  });

  if (error) {
    return failure(500, "No pudimos cargar los informes agregados.");
  }

  return success({ debriefs: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return failure(503, "Los informes de entrevistas todavía no están activados.");
  }

  const [enabled, { data: userData }] = await Promise.all([
    isCommunityFlagEnabled("interview_debriefs"),
    supabase.auth.getUser(),
  ]);
  if (!enabled) {
    return failure(503, "Los informes de entrevistas todavía no están activados.");
  }

  if (!userData.user) {
    return failure(401, "Inicia sesión para compartir tu experiencia (solo mayores de 18).");
  }

  const read = await readJsonObject(request);
  if (!read.ok) return read.response;

  const validation = validateDebriefInput(read.body);
  if (!validation.ok) {
    return failure(400, validation.error, { fieldErrors: validation.fieldErrors });
  }

  const { data, error } = await supabase
    .from("interview_debriefs")
    .insert({
      author_id: userData.user.id,
      firm_slug: validation.value.firmSlug,
      industry_slug: validation.value.industrySlug,
      role_level: validation.value.roleLevel,
      process_year: validation.value.processYear,
      rounds_count: validation.value.roundsCount,
      difficulty: validation.value.difficulty,
      summary: validation.value.summary,
    })
    .select("id, firm_slug, industry_slug, created_at")
    .single();

  if (error) {
    if (error.code === "42501") {
      return failure(
        403,
        "Compartir un informe requiere tener 18 años y haberlo declarado en tu cuenta.",
      );
    }
    return failure(500, "No pudimos guardar tu informe ahora mismo.");
  }

  return success({ debrief: data }, 201);
}
