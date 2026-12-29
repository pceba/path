import { getAdminSession } from "@/lib/admin/session";
import { isValidUuid, validateSubmissionReview } from "@/lib/admin/validation";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return Response.json(
      { ok: false, error: "Identificador de envío no válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const session = await getAdminSession(["owner", "editor"]);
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
      { ok: false, error: "Cuerpo de solicitud no válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const validation = validateSubmissionReview(body as Record<string, unknown>);
  if (!validation.ok) {
    return Response.json(
      { ok: false, error: validation.error },
      { status: 400, headers: NO_STORE },
    );
  }

  const nowIso = new Date().toISOString();
  const { data, error } = await session.supabase
    .from("submissions")
    .update({
      status: validation.value.status,
      review_note: validation.value.reviewNote,
      reviewed_by: session.userId,
      reviewed_at: nowIso,
      updated_at: nowIso,
    })
    .eq("id", id)
    .select("id, status, review_note, reviewed_at, updated_at")
    .maybeSingle();

  if (error) {
    return Response.json(
      { ok: false, error: "No se pudo actualizar el envío." },
      { status: 500, headers: NO_STORE },
    );
  }

  if (!data) {
    return Response.json(
      { ok: false, error: "Envío no encontrado." },
      { status: 404, headers: NO_STORE },
    );
  }

  return Response.json({ ok: true, submission: data }, { status: 200, headers: NO_STORE });
}
