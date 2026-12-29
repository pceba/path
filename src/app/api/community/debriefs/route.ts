import { createClient } from "@/lib/supabase/server";
import { isCommunityFlagEnabled } from "@/lib/community/flags";
import { validateDebriefInput } from "@/lib/community/validation";

export const dynamic = "force-dynamic";

const NO_STORE = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
} as const;

export async function GET(request: Request) {
  const supabase = await createClient();
  const enabled = await isCommunityFlagEnabled(supabase, "interview_debriefs");
  if (!enabled || !supabase) {
    return Response.json(
      { ok: false, error: "Los informes agregados de entrevistas todavía no están activados." },
      { status: 503, headers: NO_STORE },
    );
  }

  const url = new URL(request.url);
  const industry = url.searchParams.get("industry");

  const { data, error } = await supabase.rpc("published_interview_debriefs", {
    p_industry_slug: industry || null,
  });

  if (error) {
    return Response.json(
      { ok: false, error: "No pudimos cargar los informes agregados." },
      { status: 500, headers: NO_STORE },
    );
  }

  return Response.json({ ok: true, debriefs: data ?? [] }, { status: 200, headers: NO_STORE });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const enabled = await isCommunityFlagEnabled(supabase, "interview_debriefs");
  if (!enabled || !supabase) {
    return Response.json(
      { ok: false, error: "Los informes de entrevistas todavía no están activados." },
      { status: 503, headers: NO_STORE },
    );
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return Response.json(
      { ok: false, error: "Inicia sesión para compartir tu experiencia (solo mayores de 18)." },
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

  const validation = validateDebriefInput(body as Record<string, unknown>);
  if (!validation.ok) {
    return Response.json(
      { ok: false, error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400, headers: NO_STORE },
    );
  }

  const { data, error } = await supabase
    .from("interview_debriefs")
    .insert({
      author_id: userData.user.id,
      firm_slug: validation.value.firmSlug,
      industry_slug: validation.value.industrySlug,
      role_level: validation.value.roleLevel,
      process_year: validation.value.processYear,
      rounds_count: validation.value.roundsCount,
      difficulty: validation.value.difficulty,
      summary: validation.value.summary,
    })
    .select("id, firm_slug, industry_slug, created_at")
    .single();

  if (error) {
    if (error.code === "42501") {
      return Response.json(
        {
          ok: false,
          error: "Compartir un informe requiere tener 18 años y haberlo declarado en tu cuenta.",
        },
        { status: 403, headers: NO_STORE },
      );
    }
    return Response.json(
      { ok: false, error: "No pudimos guardar tu informe ahora mismo." },
      { status: 500, headers: NO_STORE },
    );
  }

  return Response.json({ ok: true, debrief: data }, { status: 201, headers: NO_STORE });
}
