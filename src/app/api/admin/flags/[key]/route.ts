import { revalidateTag } from "next/cache";
import { requireAdminJsonMutation } from "@/lib/admin/api";
import { isValidFlagKey, validateFlagUpdate } from "@/lib/admin/validation";
import { COMMUNITY_FLAGS_CACHE_TAG } from "@/lib/community/flags";
import { failure, success } from "@/lib/http/json";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params;
  if (!isValidFlagKey(key)) {
    return failure(400, "Clave de indicador no válida.");
  }

  const guard = await requireAdminJsonMutation(request, ["owner"]);
  if (!guard.ok) return guard.response;
  const { session, body } = guard;

  const validation = validateFlagUpdate(body);
  if (!validation.ok) {
    return failure(400, validation.error);
  }

  const patch: Record<string, unknown> = {
    enabled: validation.value.enabled,
    updated_by: session.userId,
    updated_at: new Date().toISOString(),
  };
  if (validation.value.environments) patch.environments = validation.value.environments;
  if (validation.value.note !== undefined) patch.note = validation.value.note;

  const { data, error } = await session.supabase
    .from("feature_flags")
    .update(patch)
    .eq("key", key)
    .select("key, enabled, environments, note, updated_by, updated_at")
    .maybeSingle();

  if (error) {
    return failure(500, "No se pudo actualizar el indicador.");
  }

  if (!data) {
    return failure(404, "Indicador no encontrado.");
  }

  revalidateTag(COMMUNITY_FLAGS_CACHE_TAG, { expire: 0 });
  return success({ flag: data });
}
