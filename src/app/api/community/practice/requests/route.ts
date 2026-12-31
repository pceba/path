import { isCommunityFlagEnabled } from "@/lib/community/flags";
import { validatePracticeRequestInput } from "@/lib/community/validation";
import { createClient } from "@/lib/supabase/server";
import { failure, readJsonObject, success } from "@/lib/http/json";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  if (!supabase) {
    return failure(503, "La práctica en pareja (18+) todavía no está activada.");
  }

  const [enabled, { data: userData }] = await Promise.all([
    isCommunityFlagEnabled("peer_practice"),
    supabase.auth.getUser(),
  ]);
  if (!enabled) {
    return failure(503, "La práctica en pareja (18+) todavía no está activada.");
  }

  if (!userData.user) {
    return failure(401, "Inicia sesión para consultar tus solicitudes de práctica.");
  }

  const { data, error } = await supabase
    .from("practice_requests")
    .select("id, from_user_id, to_user_id, message, status, created_at, updated_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return failure(500, "No pudimos cargar tus solicitudes de práctica.");
  }

  return success({ requests: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) {
    return failure(503, "La práctica en pareja (18+) todavía no está activada.");
  }

  const [enabled, { data: userData }] = await Promise.all([
    isCommunityFlagEnabled("peer_practice"),
    supabase.auth.getUser(),
  ]);
  if (!enabled) {
    return failure(503, "La práctica en pareja (18+) todavía no está activada.");
  }

  if (!userData.user) {
    return failure(401, "Inicia sesión para enviar una solicitud de práctica (18+).");
  }

  const read = await readJsonObject(request);
  if (!read.ok) return read.response;

  const validation = validatePracticeRequestInput(read.body);
  if (!validation.ok) {
    return failure(400, validation.error, { fieldErrors: validation.fieldErrors });
  }

  if (validation.value.toUserId === userData.user.id) {
    return failure(400, "No puedes enviarte una solicitud de práctica a ti mismo.");
  }

  const { data: recipientProfile, error: recipientError } = await supabase
    .from("practice_profiles")
    .select("user_id")
    .eq("user_id", validation.value.toUserId)
    .eq("active", true)
    .eq("status", "visible")
    .maybeSingle();

  if (recipientError) {
    return failure(500, "No pudimos enviar tu solicitud de práctica.");
  }

  if (!recipientProfile) {
    return failure(404, "Este perfil de práctica no está disponible para recibir solicitudes.");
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
      return failure(
        403,
        "No puedes enviar esta solicitud: necesitas tener 18+ años declarados en tu cuenta y que el perfil destinatario siga activo y disponible.",
      );
    }
    return failure(500, "No pudimos enviar tu solicitud de práctica.");
  }

  return success({ request: data }, 201);
}
