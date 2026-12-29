import { isCommunityFlagEnabled } from "@/lib/community/flags";
import { validatePracticeRequestInput } from "@/lib/community/validation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

export async function GET() {
  const supabase = await createClient();
  const enabled = await isCommunityFlagEnabled(supabase, "peer_practice");
  if (!enabled || !supabase) {
    return Response.json(
      { ok: false, error: "La práctica en pareja (18+) todavía no está activada." },
      { status: 503, headers: NO_STORE },
    );
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return Response.json(
      { ok: false, error: "Inicia sesión para consultar tus solicitudes de práctica." },
      { status: 401, headers: NO_STORE },
    );
  }

  const { data, error } = await supabase
    .from("practice_requests")
    .select("id, from_user_id, to_user_id, message, status, created_at, updated_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return Response.json(
      { ok: false, error: "No pudimos cargar tus solicitudes de práctica." },
      { status: 500, headers: NO_STORE },
    );
  }

  return Response.json({ ok: true, requests: data ?? [] }, { status: 200, headers: NO_STORE });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const enabled = await isCommunityFlagEnabled(supabase, "peer_practice");
  if (!enabled || !supabase) {
    return Response.json(
      { ok: false, error: "La práctica en pareja (18+) todavía no está activada." },
      { status: 503, headers: NO_STORE },
    );
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return Response.json(
      { ok: false, error: "Inicia sesión para enviar una solicitud de práctica (18+)." },
      { status: 401, headers: NO_STORE },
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

  const validation = validatePracticeRequestInput(body as Record<string, unknown>);
  if (!validation.ok) {
    return Response.json(
      { ok: false, error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400, headers: NO_STORE },
    );
  }

  if (validation.value.toUserId === userData.user.id) {
    return Response.json(
      { ok: false, error: "No puedes enviarte una solicitud de práctica a ti mismo." },
      { status: 400, headers: NO_STORE },
    );
  }

  const { data, error } = await supabase
    .from("practice_requests")
    .insert({
      from_user_id: userData.user.id,
      to_user_id: validation.value.toUserId,
      message: validation.value.message,
      status: "pending",
    })
    .select("id, to_user_id, status, created_at")
    .single();

  if (error) {
    if (error.code === "42501") {
      return Response.json(
        {
          ok: false,
          error: "Enviar solicitudes requiere tener 18 años y haberlo declarado en tu cuenta.",
        },
        { status: 403, headers: NO_STORE },
      );
    }
    return Response.json(
      { ok: false, error: "No pudimos enviar tu solicitud de práctica." },
      { status: 500, headers: NO_STORE },
    );
  }

  return Response.json({ ok: true, request: data }, { status: 201, headers: NO_STORE });
}
