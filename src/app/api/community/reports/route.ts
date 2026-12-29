import { createClient } from "@/lib/supabase/server";
import { isCommunityFlagEnabled } from "@/lib/community/flags";
import { validateReportInput } from "@/lib/community/validation";
import { failure, readJsonObject, success } from "@/lib/http/json";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const supabase = await createClient();
  const enabled = await isCommunityFlagEnabled(supabase, "community_questions");
  if (!enabled || !supabase) {
    return failure(503, "Los avisos de comunidad todavía no están activados.");
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return failure(401, "Inicia sesión para enviar un aviso de moderación.");
  }

  const read = await readJsonObject(request);
  if (!read.ok) return read.response;

  const validation = validateReportInput(read.body);
  if (!validation.ok) {
    return failure(400, validation.error, { fieldErrors: validation.fieldErrors });
  }

  const { error } = await supabase.from("community_reports").insert({
    reporter_id: userData.user.id,
    target_type: validation.value.targetType,
    target_id: validation.value.targetId,
    category: validation.value.category,
    details: validation.value.details,
  });

  if (error) {
    return failure(500, "No pudimos registrar tu aviso ahora mismo.");
  }

  return success({}, 201);
}
