import { requireCommunityAccess } from "@/lib/community/flags";
import { validateReportInput } from "@/lib/community/validation";
import { failure, readJsonObject, success } from "@/lib/http/json";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const access = await requireCommunityAccess({
    flag: "community_questions",
    disabledMessage: "Los avisos de comunidad todavía no están activados.",
    requireAuth: true,
    unauthenticatedMessage: "Inicia sesión para enviar un aviso de moderación.",
  });
  if (!access.ok) return access.response;
  const { supabase, user } = access;

  const read = await readJsonObject(request);
  if (!read.ok) return read.response;

  const validation = validateReportInput(read.body);
  if (!validation.ok) {
    return failure(400, validation.error, { fieldErrors: validation.fieldErrors });
  }

  const { error } = await supabase.from("community_reports").insert({
    reporter_id: user.id,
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
