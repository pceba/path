import { isCommunityFlagEnabled } from "@/lib/community/flags";
import { validatePracticeProfileInput } from "@/lib/community/validation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

export async function GET(request: Request) {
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
      { ok: false, error: "Inicia sesión para ver perfiles de práctica en pareja (18+)." },
      { status: 401, headers: NO_STORE },
    );
  }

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
    return Response.json(
      { ok: false, error: "No pudimos cargar los perfiles de práctica." },
      { status: 500, headers: NO_STORE },
    );
  }

  return Response.json({ ok: true, profiles: data ?? [] }, { status: 200, headers: NO_STORE });
}

export async function PUT(request: Request) {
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
      { ok: false, error: "Inicia sesión para crear tu perfil de práctica (18+)." },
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

  const validation = validatePracticeProfileInput(body as Record<string, unknown>);
  if (!validation.ok) {
    return Response.json(
      { ok: false, error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400, headers: NO_STORE },
    );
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
      return Response.json(
        {
          ok: false,
          error: "La práctica en pareja requiere tener 18 años y haberlo declarado en tu cuenta.",
        },
        { status: 403, headers: NO_STORE },
      );
    }
    return Response.json(
      { ok: false, error: "No pudimos guardar tu perfil de práctica." },
      { status: 500, headers: NO_STORE },
    );
  }

  return Response.json({ ok: true, profile: data }, { status: 200, headers: NO_STORE });
}
