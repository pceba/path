import { requireAdminJsonMutation } from "@/lib/admin/api";
import { isValidUuid, validateSubmissionReview } from "@/lib/admin/validation";
import { failure, success } from "@/lib/http/json";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return failure(400, "Identificador de envío no válido.");
  }

  const guard = await requireAdminJsonMutation(request, ["owner", "editor"]);
  if (!guard.ok) return guard.response;
  const { session, body } = guard;

  const validation = validateSubmissionReview(body);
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
