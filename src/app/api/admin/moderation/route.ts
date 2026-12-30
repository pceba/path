import { getAdminSession } from "@/lib/admin/session";
import { validateModerationDecision } from "@/lib/community/validation";
import { failure, readJsonObject, success } from "@/lib/http/json";

export const dynamic = "force-dynamic";

type ModerationUpdatePlan =
  | { kind: "none" }
  | { kind: "unsupported" }
  | {
      kind: "update";
      table:
        "community_questions" | "community_answers" | "interview_debriefs" | "practice_profiles";
      matchColumn: "id" | "user_id";
      payload: Record<string, unknown>;
    };

function resolveModerationUpdate(
  targetType: "question" | "answer" | "debrief" | "practice_profile" | "user",
  action: "hide" | "remove" | "restore" | "dismiss" | "restrict_user",
  now: string,
): ModerationUpdatePlan {
  if (action === "dismiss") {
    return { kind: "none" };
  }

  if (action !== "hide" && action !== "remove" && action !== "restore") {
    return { kind: "unsupported" };
  }

  if (targetType === "question" || targetType === "answer") {
    const nextStatus =
      action === "restore" ? "visible" : action === "remove" ? "removed" : "hidden";
    return {
      kind: "update",
      table: targetType === "question" ? "community_questions" : "community_answers",
      matchColumn: "id",
      payload: { status: nextStatus, updated_at: now },
    };
  }

  if (targetType === "debrief") {
    const nextStatus = action === "restore" ? "visible" : "hidden";
    return {
      kind: "update",
      table: "interview_debriefs",
      matchColumn: "id",
      payload: { status: nextStatus },
    };
  }

  if (targetType === "practice_profile") {
    const nextStatus =
      action === "restore" ? "visible" : action === "remove" ? "removed" : "hidden";
    return {
      kind: "update",
      table: "practice_profiles",
      matchColumn: "user_id",
      payload: { status: nextStatus, updated_at: now },
    };
  }

  return { kind: "unsupported" };
}

/**
 * Resolves or dismisses a DSA community report and records an append-only
 * `moderation_actions` entry with a mandatory statement of reasons (DSA Art. 17).
 * Runs under the signed-in moderator/owner's RLS session (requires MFA aal2).
 */
export async function POST(request: Request) {
  const session = await getAdminSession(["owner", "moderator"]);
  if (!session.ok) {
    const status =
      session.reason === "unconfigured" ? 503 : session.reason === "unauthenticated" ? 401 : 403;
    return failure(status, "Acceso denegado.", { reason: session.reason });
  }

  const read = await readJsonObject(request);
  if (!read.ok) return read.response;

  const validation = validateModerationDecision(read.body);
  if (!validation.ok) {
    return failure(400, validation.error);
  }

  const decision = validation.value;
  const updatePlan = resolveModerationUpdate(
    decision.targetType,
    decision.action,
    new Date().toISOString(),
  );

  if (updatePlan.kind === "unsupported") {
    return failure(400, "La combinación de objetivo y acción de moderación no está soportada.");
  }

  // Enforce the content update before recording the append-only audit entry or closing the report.
  if (updatePlan.kind === "update") {
    const { error: contentError } = await session.supabase
      .from(updatePlan.table)
      .update(updatePlan.payload)
      .eq(updatePlan.matchColumn, decision.targetId);

    if (contentError) {
      return failure(500, "No se pudo aplicar el cambio sobre el contenido moderado.");
    }
  }

  const { data: actionRow, error: actionError } = await session.supabase
    .from("moderation_actions")
    .insert({
      report_id: decision.reportId,
      actor_id: session.userId,
      target_type: decision.targetType,
      target_id: decision.targetId,
      action: decision.action,
      reason_code: decision.reasonCode,
      statement_of_reasons: decision.statementOfReasons,
    })
    .select(
      "id, report_id, target_type, target_id, action, reason_code, statement_of_reasons, created_at",
    )
    .single();

  if (actionError) {
    return failure(500, "No se pudo registrar la acción de moderación.");
  }

  const { error: reportError } = await session.supabase
    .from("community_reports")
    .update({ status: decision.reportStatus })
    .eq("id", decision.reportId);

  if (reportError) {
    return failure(500, "Acción registrada, pero no se pudo cerrar el aviso.");
  }

  return success({ action: actionRow, reportStatus: decision.reportStatus }, 201);
}
