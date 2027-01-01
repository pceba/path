import { revalidateTag } from "next/cache";
import { getAdminSession } from "@/lib/admin/session";
import { isValidFlagKey, validateFlagUpdate } from "@/lib/admin/validation";
import { COMMUNITY_FLAGS_CACHE_TAG } from "@/lib/community/flags";
import { failure, readJsonObject, success } from "@/lib/http/json";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params;
  if (!isValidFlagKey(key)) {
    return failure(400, "Clave de indicador no válida.");
  }

  const session = await getAdminSession(["owner"]);
  if (!session.ok) {
    const status =
      session.reason === "unconfigured" ? 503 : session.reason === "unauthenticated" ? 401 : 403;
    return failure(status, "Acceso denegado.", { reason: session.reason });
  }

  const read = await readJsonObject(request);
  if (!read.ok) return read.response;

  const validation = validateFlagUpdate(read.body);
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
