import { getAdminSession } from "@/lib/admin/session";
import { isValidUuid, validateSubmissionReview } from "@/lib/admin/validation";
import { failure, readJsonObject, success } from "@/lib/http/json";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return failure(400, "Identificador de envío no válido.");
  }

  const session = await getAdminSession(["owner", "editor"]);
  if (!session.ok) {
    const status =
      session.reason === "unconfigured" ? 503 : session.reason === "unauthenticated" ? 401 : 403;
    return failure(status, "Acceso denegado.", { reason: session.reason });
  }

  const read = await readJsonObject(request);
  if (!read.ok) return read.response;

  const validation = validateSubmissionReview(read.body);
  if (!validation.ok) {
    return failure(400, validation.error);
  }

  const nowIso = new Date().toISOString();
  const patch: Record<string, unknown> = {
    status: validation.value.status,
    reviewed_by: session.userId,
    reviewed_at: nowIso,
    updated_at: nowIso,
  };
  if (validation.value.reviewNote !== undefined) {
    patch.review_note = validation.value.reviewNote;
  }

  const { data, error } = await session.supabase
    .from("submissions")
    .update(patch)
    .eq("id", id)
    .select("id, status, review_note, reviewed_at, updated_at")
    .maybeSingle();

  if (error) {
    return failure(500, "No se pudo actualizar el envío.");
  }

  if (!data) {
    return failure(404, "Envío no encontrado.");
  }

  return success({ submission: data });
}
