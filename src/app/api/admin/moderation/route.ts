import { getAdminSession } from "@/lib/admin/session";
import { validateModerationDecision } from "@/lib/community/validation";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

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
    return Response.json(
      { ok: false, error: "Acceso denegado.", reason: session.reason },
      { status, headers: NO_STORE },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { ok: false, error: "Formato JSON no válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  if (!body || typeof body !== "object") {
    return Response.json(
      { ok: false, error: "Solicitud no válida." },
      { status: 400, headers: NO_STORE },
    );
  }

  const validation = validateModerationDecision(body as Record<string, unknown>);
  if (!validation.ok) {
    return Response.json(
      { ok: false, error: validation.error },
      { status: 400, headers: NO_STORE },
    );
  }

  const decision = validation.value;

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
    return Response.json(
      { ok: false, error: "No se pudo registrar la acción de moderación." },
      { status: 500, headers: NO_STORE },
    );
  }

  // Apply content visibility change when targeting a question or answer.
  if (
    (decision.targetType === "question" || decision.targetType === "answer") &&
    (decision.action === "hide" || decision.action === "remove" || decision.action === "restore")
  ) {
    const nextStatus =
      decision.action === "restore"
        ? "visible"
        : decision.action === "remove"
          ? "removed"
          : "hidden";
    const table = decision.targetType === "question" ? "community_questions" : "community_answers";
    await session.supabase
      .from(table)
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq("id", decision.targetId);
  }

  const { error: reportError } = await session.supabase
    .from("community_reports")
    .update({ status: decision.reportStatus })
    .eq("id", decision.reportId);

  if (reportError) {
    return Response.json(
      { ok: false, error: "Acción registrada, pero no se pudo cerrar el aviso." },
      { status: 500, headers: NO_STORE },
    );
  }

  return Response.json(
    { ok: true, action: actionRow, reportStatus: decision.reportStatus },
    { status: 201, headers: NO_STORE },
  );
}
