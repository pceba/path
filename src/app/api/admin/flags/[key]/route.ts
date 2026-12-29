import { getAdminSession } from "@/lib/admin/session";
import { isValidFlagKey, validateFlagUpdate } from "@/lib/admin/validation";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

export async function PATCH(request: Request, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params;
  if (!isValidFlagKey(key)) {
    return Response.json(
      { ok: false, error: "Clave de flag no válida." },
      { status: 400, headers: NO_STORE },
    );
  }

  const session = await getAdminSession(["owner"]);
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

  const validation = validateFlagUpdate(body as Record<string, unknown>);
  if (!validation.ok) {
    return Response.json(
      { ok: false, error: validation.error },
      { status: 400, headers: NO_STORE },
    );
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
    return Response.json(
      { ok: false, error: "No se pudo actualizar el flag." },
      { status: 500, headers: NO_STORE },
    );
  }

  if (!data) {
    return Response.json(
      { ok: false, error: "Flag no encontrado." },
      { status: 404, headers: NO_STORE },
    );
  }

  return Response.json({ ok: true, flag: data }, { status: 200, headers: NO_STORE });
}
