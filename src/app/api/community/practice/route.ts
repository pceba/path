import { isCommunityFlagEnabled } from "@/lib/community/flags";
import { validatePracticeProfileInput } from "@/lib/community/validation";
import { createClient } from "@/lib/supabase/server";
import { failure, readJsonObject, success } from "@/lib/http/json";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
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
    return failure(401, "Inicia sesión para ver perfiles de práctica en pareja (18+).");
  }

  const url = new URL(request.url);
  const industry = url.searchParams.get("industry");

  let query = supabase
    .from("practice_profiles")
    .select("user_id, industry_slug, practice_kind, availability_slots, bio, updated_at")
    .eq("active", true)
    .eq("status", "visible")
    .order("updated_at", { ascending: false })
    .limit(50);

  if (industry) {
    query = query.eq("industry_slug", industry);
  }

  const { data, error } = await query;
  if (error) {
    return failure(500, "No pudimos cargar los perfiles de práctica.");
  }

  return success({ profiles: data ?? [] });
}

export async function PUT(request: Request) {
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
    return failure(401, "Inicia sesión para crear tu perfil de práctica (18+).");
  }

  const read = await readJsonObject(request);
  if (!read.ok) return read.response;

  const validation = validatePracticeProfileInput(read.body);
  if (!validation.ok) {
    return failure(400, validation.error, { fieldErrors: validation.fieldErrors });
  }

  const { data, error } = await supabase
    .from("practice_profiles")
    .upsert(
      {
        user_id: userData.user.id,
        industry_slug: validation.value.industrySlug,
        practice_kind: validation.value.practiceKind,
        availability_slots: validation.value.availabilitySlots,
        bio: validation.value.bio,
        active: validation.value.active,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    )
    .select("user_id, industry_slug, practice_kind, availability_slots, bio, active, updated_at")
    .single();

  if (error) {
    if (error.code === "42501") {
      return failure(
        403,
        "No puedes guardar tu perfil de práctica: necesitas tener 18+ años declarados en tu cuenta y que el perfil no esté restringido por moderación.",
      );
    }
    return failure(500, "No pudimos guardar tu perfil de práctica.");
  }

  return success({ profile: data });
}
