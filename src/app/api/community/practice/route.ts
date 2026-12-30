import { requireCommunityAccess } from "@/lib/community/flags";
import { validatePracticeProfileInput } from "@/lib/community/validation";
import { failure, readJsonObject, success } from "@/lib/http/json";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const access = await requireCommunityAccess({
    flag: "peer_practice",
    disabledMessage: "La práctica en pareja (18+) todavía no está activada.",
    requireAuth: true,
    unauthenticatedMessage: "Inicia sesión para ver perfiles de práctica en pareja (18+).",
  });
  if (!access.ok) return access.response;
  const { supabase } = access;

  const url = new URL(request.url);
  const industry = url.searchParams.get("industry");

  let query = supabase
    .from("practice_profiles")
    .select("user_id, industry_slug, practice_kind, availability_slots, bio, updated_at")
    .eq("active", true)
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
  const access = await requireCommunityAccess({
    flag: "peer_practice",
    disabledMessage: "La práctica en pareja (18+) todavía no está activada.",
    requireAuth: true,
    unauthenticatedMessage: "Inicia sesión para crear tu perfil de práctica (18+).",
  });
  if (!access.ok) return access.response;
  const { supabase, user } = access;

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
        user_id: user.id,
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
        "La práctica en pareja requiere tener 18 años y haberlo declarado en tu cuenta.",
      );
    }
    return failure(500, "No pudimos guardar tu perfil de práctica.");
  }

  return success({ profile: data });
}
